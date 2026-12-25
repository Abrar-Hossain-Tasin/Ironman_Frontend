// Lists every sentence of the pages, and of the backend's answers, that has no Bangla yet in messages/pages.bn.json.
//   node scripts/texts.mjs [folder or file …]   only these, for example components/shop
//   node scripts/texts.mjs --unused             Bangla that no page needs any more
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve(import.meta.dirname, '..')
const backend = path.resolve(root, '../Ironman_Backend/src/main/java')
const args = process.argv.slice(2)
const bangla = JSON.parse(fs.readFileSync(path.join(root, 'messages/pages.bn.json'), 'utf8'))
// Icons, cookies and the like: they look like words, but nobody reads them
const notShown = new Set(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'texts-not-shown.json'), 'utf8')))
const found = new Map()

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
      let sentence = ''
      let written = false
      for (const child of node.children) {
        if (ts.isJsxText(child)) {
          const text = jsxText(child.text)
          sentence += text
          if (/[A-Za-z]/.test(text)) written = true
        } else if (ts.isJsxExpression(child)) {
          if (!child.expression) continue
          const plain = ts.isStringLiteral(child.expression) ? child.expression.text : null
          sentence += plain ?? `{${next()}}`
        } else sentence += `{${next()}}`
      }
      if (written) add(sentence, where)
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
        if (looksLikeText(text)) add(text, where)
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

const only = args.filter((arg) => !arg.startsWith('--'))
for (const folder of only.length ? only.filter((one) => one !== 'backend') : ['app', 'components', 'lib'])
  files(path.resolve(root, folder), /\.tsx?$/).filter((file) => !/words[\\/]/.test(file)).forEach(read)
if (!only.length || only.includes('backend')) files(backend, /\.java$/).forEach(readJava)

if (args.includes('--unused')) Object.keys(bangla).filter((text) => !found.has(text)).forEach((text) => console.log(text))
else {
  const missing = [...found].filter(([text]) => !bangla[text])
  let last = ''
  for (const [text, where] of missing) {
    if (where !== last) console.log(`# ${last = where}`)
    console.log(text)
  }
  console.log(`\n${missing.length} of ${found.size} sentences have no Bangla yet, ${missing.reduce((sum, [text]) => sum + text.length, 0)} letters`)
}
