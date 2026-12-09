import ts from 'typescript'
import type { ComponentUsage } from '../../src/dev/flow-map/core/flow-graph'

export type ActionHelperFactory = 'Server' | 'TableFetch' | 'TableMutation'

const modulePath = (file: string) => `@/${file.replace(/^src\//, '').replace(/\.tsx?$/, '')}`

const importLines = (entries: Array<[name: string, fileOrSpecifier: string]>) =>
  entries
    .map(([name, fileOrSpecifier]) => ({
      name,
      specifier: fileOrSpecifier.startsWith('@/') ? fileOrSpecifier : modulePath(fileOrSpecifier),
    }))
    .sort((left, right) => left.specifier.localeCompare(right.specifier))
    .map(({ name, specifier }) => `import { ${name} } from '${specifier}'`)
    .join('\n')

function typeMembers(sourceFile: ts.SourceFile, type: ts.TypeNode | undefined): ts.NodeArray<ts.TypeElement> | null {
  if (!type) return null
  if (ts.isTypeLiteralNode(type)) return type.members
  if (!ts.isTypeReferenceNode(type) || !ts.isIdentifier(type.typeName)) return null

  const name = type.typeName.text
  for (const statement of sourceFile.statements) {
    if (ts.isTypeAliasDeclaration(statement) && statement.name.text === name) return typeMembers(sourceFile, statement.type)
    if (ts.isInterfaceDeclaration(statement) && statement.name.text === name && !statement.heritageClauses) return statement.members
  }
  return null
}

/** Props obligatorias del primer parámetro de una función exportada; `null` si su tipo se declara en otro archivo. */
export function requiredProps(file: string, source: string, functionName: string): string[] | null {
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    false,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  )
  const declaration = sourceFile.statements.find(
    (statement): statement is ts.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === functionName
  )
  const parameter = declaration?.parameters[0]
  if (!declaration) return null
  if (!parameter || parameter.questionToken || parameter.initializer) return []

  const members = typeMembers(sourceFile, parameter.type)
  return members
    ? members.flatMap(member =>
        ts.isPropertySignature(member) && !member.questionToken && member.name ? [member.name.getText(sourceFile)] : []
      )
    : null
}

export function componentUsage(file: string, source: string, componentName: string): ComponentUsage {
  const props = requiredProps(file, source, componentName) ?? []
  const attributes = props.map(prop => ` ${prop}={${prop}}`).join('')
  return { code: `<${componentName}${attributes} />`, imports: importLines([[componentName, file]]) }
}

export function modalUsage(file: string, source: string): ComponentUsage | undefined {
  const openHelper = source.match(/export function (open\w*Modal)\b/)?.[1]
  if (!openHelper) return undefined

  const props = requiredProps(file, source, openHelper) ?? []
  return { code: `${openHelper}(${props.length > 0 ? `{ ${props.join(', ')} }` : ''})`, imports: importLines([[openHelper, file]]) }
}

export function actionUsage(file: string, helper: string, factory: ActionHelperFactory, hasInput: boolean): ComponentUsage {
  if (factory === 'TableFetch') {
    return {
      code: `const table = useDataTable({ fetchAction: ${helper} })`,
      imports: importLines([
        [helper, file],
        ['useDataTable', '@/shared/hooks/use-data-table'],
      ]),
    }
  }

  return { code: `const result = await ${helper}(${hasInput ? 'input' : ''})`, imports: importLines([[helper, file]]) }
}
