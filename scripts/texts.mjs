// Lists every sentence of the pages, and of the backend's answers, that has no Bangla yet in messages/pages.bn.json.
//   node scripts/texts.mjs [folder or file …]   only these, for example components/shop
//   node scripts/texts.mjs --unused             Bangla that stands in no page. Words from the backend, such as steps and rights, are in this list too
// Every run also tries the examples of word-examples.json. Something missing or wrong ends with 1, so the whole check sees it.
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve(import.meta.dirname, '..')
const backend = path.resolve(root, '../Ironman_Backend/src/main/java')
const args = process.argv.slice(2)
const banglaIn = (name) => JSON.parse(fs.readFileSync(path.join(root, `messages/${name}.bn.json`), 'utf8'))
/** What comes with every page, and what only the pages of the shop and the office load, see lib/words/words.ts. */
const [forAll, forOffice] = [banglaIn('pages'), banglaIn('office')]
const bangla = { ...forAll, ...forOffice }
// Icons, cookies and the like: they look like words, but nobody reads them
const notShown = new Set(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'texts-not-shown.json'), 'utf8')))
const found = new Map()
/** Also what is known in pieces. Plain words do not depend on capital letters. */
const said = new Set()
const note = (text) => said.add(text.replace(/\s+/g, ' ').trim().toLowerCase())

// The pages put many sentences together from known parts. So the translator of the pages itself says what stays English
const translator = ts.transpileModule(fs.readFileSync(path.join(root, 'lib/words/words.ts'), 'utf8'), { compilerOptions: { module: 'esnext', target: 'es2022' } }).outputText
const speaker = (words) => import(`data:text/javascript;base64,${Buffer.from(translator.replace(/^import bangla .*$/m, () => `const bangla = ${JSON.stringify(words)}`)).toString('base64')}`)
const { say, learnNames } = await speaker(bangla)
const { say: sayToVisitor } = await speaker(forAll)
// What stands right before a word is an icon or another element, and the page says it with a mark
const knows = (words, speak, text) => Boolean(words[text]) || !/\b[A-Za-z]?[a-z]{2,}\b/.test(speak(text.replace(/([.!?])(\{\d\})+$/, '$1').replace(/\{(\d)\}(?=[A-Za-z])/g, '\u0001$1\u0002').replace(/\{\d\}/g, '7'), 'bn'))
const hasBangla = (text) => knows(bangla, say, text)

// Not shown to anybody, or never to be translated
const silentProps = /^(className|.*ClassName|href|src|type|name|id|key|role|variant|size|tone|autoComplete|inputMode|target|rel|method|d|viewBox|fill|stroke.*|style|as|htmlFor|accept|capture|sizes|pattern|step|min|max|value|defaultValue|icon|right|translate|kind|color|data-.*|aria-(?!label$).*)$/
const silentCalls = /^(require|import|apiFetch|fetch|getItem|setItem|removeItem|querySelector.*|addEventListener|removeEventListener|includes|startsWith|endsWith|indexOf|split|join|replace|replaceAll|useTranslations|push|get|set|has|append|toLocale.*|DateTimeFormat|test|match|localeCompare|useRight|cn|createElement|dynamic|Event|CustomEvent|matchMedia|postMessage)$/

function add(text, where) {
  const words = text.replace(/\s+/g, ' ').trim()
  const fixed = words.replace(/\{\d\}/g, '')
  if (/[A-Za-z]{2}/.test(fixed) && !notShown.has(words)) found.set(words, found.get(words) ?? where)
}

/** The text of an expression, with {0} for every value. Null: it is no text. */
function textOf(node, next) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isParenthesizedExpression(node)) return textOf(node.expression, next)
  if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map((span) => `{${next()}}${span.literal.text}`).join('')
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const [left, right] = [textOf(node.left, next), textOf(node.right, next)]
    return left === null && right === null ? null : (left ?? `{${next()}}`) + (right ?? `{${next()}}`)
  }
  return null
}

const VALUE = '\0'
const numbered = (text) => { let n = 0; return text.replaceAll(VALUE, () => `{${n++}}`) }
const join = (all) => all.reduce((done, next) => done.flatMap((one) => next.map((other) => one + other)), [''])

/** "{name} {back ? 'came' : 'comes'}." is two sentences. Every text that the expression can have, and the words in it. */
function choices(node, words) {
  if (ts.isParenthesizedExpression(node)) return choices(node.expression, words)
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text]
  if (ts.isTemplateExpression(node)) return join([[node.head.text], ...node.templateSpans.flatMap((span) => [choices(span.expression, words), [span.literal.text]])])
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return join([choices(node.left, words), choices(node.right, words)])
  if (ts.isConditionalExpression(node)) {
    const both = [node.whenTrue, node.whenFalse].map((one) => (one.kind === ts.SyntaxKind.NullKeyword ? [''] : choices(one, words)))
    const text = both.flat().filter((one) => /[A-Za-z]{2}/.test(one))
    if (!text.length) return [VALUE]
    words.push(...text)
    return [...new Set(both.flat())]
  }
  return [VALUE]
}

/** Where the sentence as a whole is not known, a page says each piece between its elements and values alone. */
const inPieces = (form) => form.split(VALUE).every((one) => hasBangla(one.trim()))

/** The sentence as a whole is enough if its words have Bangla too. If not, every form of it needs its own. */
function addForms(sentence, forms, words, where, inPage = false) {
  words.forEach(note)
  if (forms.length > 24) return add(sentence, where)
  forms.forEach((form) => [numbered(form), ...form.split(VALUE)].forEach(note))
  forms.filter((form) => !inPage || !inPieces(form)).forEach((form) => add(numbered(form), where))
}

const counter = () => { let n = 0; return () => n++ }

/** The same rules for spaces and line ends as in a page. */
function jsxText(text) {
  const lines = text.split(/\r?\n/)
  return lines.map((line, i) => (i ? line.trimStart() : line)).map((line, i) => (i < lines.length - 1 ? line.trimEnd() : line)).filter(Boolean).join(' ')
    .replace(/&(apos|quot|amp|copy|nbsp|lt|gt);/g, (_, name) => ({ apos: "'", quot: '"', amp: '&', copy: '©', nbsp: ' ', lt: '<', gt: '>' })[name])
}

function looksLikeText(text) {
  const words = text.trim()
  if (!/[A-Za-z]{2}/.test(words) || /^[a-z0-9_.:/#?&=+*@{}[\]()%,-]*$/.test(words) || /^(\/|#|https?:|@\/|image\/|application\/)/.test(words)) return false
  if (/(^|\s)(-?(m|p|px|py|mt|mb|ml|mr|pt|pb|w|h|gap|text|bg|border|flex|grid|rounded|space|min-w|max-w|z|top|left|inset|ring|shadow|font|items|justify|sm|md|lg|xl|hover|focus|divide|overflow|col|row|leading|tracking|opacity)[-:][a-z0-9[\]./:-]+)(\s|$)/.test(words)) return false
  return /^[A-Z“"(+{…]/.test(words) || /\s/.test(words)
}

function read(file) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const where = path.relative(root, file).replaceAll('\\', '/')
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node) || ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) return
    if (ts.isJsxAttribute(node) && silentProps.test(node.name.getText())) return
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
      if (ts.isJsxElement(node) && node.openingElement.attributes.properties.some((p) => ts.isJsxAttribute(p) && p.name.getText() === 'translate')) return
      const next = counter()
      const [parts, words] = [[], []]
      let sentence = ''
      let written = false
      for (const child of node.children) {
        if (ts.isJsxText(child)) {
          const text = jsxText(child.text)
          sentence += text
          parts.push([text])
          if (/[A-Za-z]/.test(text)) written = true
        } else if (ts.isJsxExpression(child)) {
          if (!child.expression) continue
          const plain = ts.isStringLiteral(child.expression) ? child.expression.text : null
          sentence += plain ?? `{${next()}}`
          parts.push(plain ? [plain] : choices(child.expression, words))
        } else {
          sentence += `{${next()}}`
          parts.push([VALUE])
        }
      }
      if (written || words.some((word) => /[a-z]{2}/.test(word) && looksLikeText(`{0} ${word}`))) addForms(sentence, parts.reduce((sum, part) => sum * part.length, 1) > 24 ? new Array(25) : join(parts), words, where, true)
      if (ts.isJsxElement(node)) visit(node.openingElement)
      node.children.forEach((child) => { if (!ts.isJsxText(child) && !(ts.isJsxExpression(child) && child.expression && ts.isStringLiteral(child.expression))) visit(child) })
      return
    }
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const name = ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : node.expression.getText()
      if (silentCalls.test(name)) { node.arguments?.forEach((arg) => { if (textOf(arg, counter()) === null) visit(arg) }); return }
    }
    if (ts.isBinaryExpression(node) && /^[!=]==?$/.test(node.operatorToken.getText())) return
    if (ts.isCaseClause(node)) { node.statements.forEach(visit); return }
    if (ts.isPropertyAssignment(node) && silentProps.test(node.name.getText().replaceAll("'", '')) && !/^(name|value|kind|step|size|min|max)$/.test(node.name.getText())) return
    if (ts.isPropertyAssignment(node)) { visit(node.initializer); return }
    if (ts.isElementAccessExpression(node)) { visit(node.expression); return }
    if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) return
    if (ts.isStringLiteral(node) || ts.isTemplateExpression(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isBinaryExpression(node)) {
      const text = textOf(node, counter())
      if (text !== null) {
        const words = []
        const forms = choices(node, words)
        if (looksLikeText(text) || (words.length && /\{\d\}/.test(text) && forms.some((form) => looksLikeText(numbered(form))))) addForms(text, forms, words, where)
        if (ts.isTemplateExpression(node)) node.templateSpans.forEach((span) => visit(span.expression))
        return
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

/** What the backend refuses with. Its messages it says in Bangla itself. */
function readJava(file) {
  const code = fs.readFileSync(file, 'utf8')
  const where = path.relative(backend, file).replaceAll('\\', '/').replace('com/ironman/', 'backend/')
  for (const start of code.matchAll(/(?:Exception\(|entry\("[a-z_]+", |message = |ApiMessage\(|CodeSentResponse\()(?=[^)]*")/g)) {
    let i = start.index + start[0].length, depth = 0, text = '', n = 0, value = false
    for (; i < code.length; i++) {
      const c = code[i]
      if (c === '"') {
        const end = /(?:[^"\\]|\\.)*/y; end.lastIndex = i + 1
        const part = end.exec(code)[0]
        if (depth === 0) { if (value) { text += `{${n++}}`; value = false } text += part.replace(/\\"/g, '"').replace(/\\n/g, ' ') }
        i = end.lastIndex
      } else if (c === '(') { depth++; value = true } else if (c === ')') { if (depth-- === 0) break } else if ((c === ',' || c === ';') && depth === 0) break
      else if (/[A-Za-z]/.test(c)) value = true
    }
    if (value && text) text += `{${n}}`
    if (looksLikeText(text)) add(text, where)
  }
}

function files(folder, ending) {
  if (fs.statSync(folder).isFile()) return [folder]
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(path.join(folder, entry.name), ending) : ending.test(entry.name) ? [path.join(folder, entry.name)] : [])
}

/** Every file that a visitor or a customer can meet: what the pages outside of the shop and the office bring along. The titles of all pages stand around them. */
function forEverybody() {
  const met = new Set()
  const meet = (file) => {
    if (met.has(file)) return
    met.add(file)
    for (const [, name] of fs.readFileSync(file, 'utf8').matchAll(/(?:from|import\() ?['"](@\/[^'"]+|\.[^'"]+)['"]/g)) {
      const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(file), name)
      for (const ending of ['.ts', '.tsx', '.app.ts', '.app.tsx', '.web.ts', '.web.tsx']) if (fs.existsSync(base + ending)) meet(base + ending)
    }
  }
  const pages = files(path.join(root, 'app'), /\.tsx?$/)
  pages.filter((file) => !/^(admin|worker|delivery|money|decisions)$/.test(path.relative(path.join(root, 'app'), file).split(path.sep)[0])).forEach(meet)
  return new Set([...met, ...pages])
}

const only = args.filter((arg) => !arg.startsWith('--'))
for (const folder of only.length ? only.filter((one) => one !== 'backend') : ['app', 'components', 'lib'])
  files(path.resolve(root, folder), /\.tsx?$/).filter((file) => !/words[\\/]|[\\/]route\./.test(file)).forEach(read)
if (!only.length || only.includes('backend')) files(backend, /\.java$/).forEach(readJava)

if (args.includes('--unused')) Object.keys(bangla).filter((text) => !found.has(text) && !said.has(text.toLowerCase())).forEach((text) => console.log(text))
else {
  const missing = [...found].filter(([text]) => !hasBangla(text))
  let last = ''
  for (const [text, where] of missing) {
    if (where !== last) console.log(`# ${last = where}`)
    console.log(text)
  }
  console.log(`\n${missing.length} of ${found.size} sentences have no Bangla yet, ${missing.reduce((sum, [text]) => sum + text.length, 0)} letters`)

  // A visitor would read them in English
  const everybody = forEverybody()
  const hidden = new Set()
  const all = new Set(found.keys())
  for (const file of everybody) {
    if (/words[\/]/.test(file)) continue
    found.clear()
    read(file)
    for (const text of found.keys()) if (sayToVisitor(text, 'bn') !== say(text, 'bn')) hidden.add(`${text}  (${sayToVisitor(text, 'bn')} / ${say(text, 'bn')})`)
  }
  found.clear()
  for (const text of all) found.set(text, '')
  hidden.forEach((text) => console.log(`Move from office.bn.json to pages.bn.json, a visitor or a customer can see it: ${text}`))
  if (hidden.size) process.exitCode = 1
}

// Names from the settings of the shop. Without them this is not what a phone does
learnNames([
  ['Shirt', 'শার্ট'], ['Saree', 'শাড়ি'], ['Bed sheet', 'বিছানার চাদর'], ['Pillow cover', 'বালিশের কভার'],
  ['Wash', 'ধোয়া'], ['Iron', 'ইস্ত্রি'], ['Wash+Iron', 'ধোয়া ও ইস্ত্রি'], ['Dry Clean', 'ড্রাই ক্লিন'], ['Steam', 'স্টিম'],
  ['Sector 4, Block A to D', 'সেক্টর 4, ব্লক এ থেকে ডি'], ['Bashundhara R/A, Block A to D', 'বসুন্ধরা আ/এ, ব্লক এ থেকে ডি']
])
const examples = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'word-examples.json'), 'utf8'))
const wrong = examples.filter(([english, says]) => say(english, 'bn') !== says)
wrong.forEach(([english, says]) => console.log(`WRONG  ${english}\n  is:        ${say(english, 'bn')}\n  should be: ${says}`))
if (wrong.length || (!args.includes('--unused') && [...found.keys()].some((text) => !hasBangla(text)))) process.exitCode = 1
