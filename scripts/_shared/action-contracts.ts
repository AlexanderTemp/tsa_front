import ts from 'typescript'

type ContractDeclaration = { key: string; name: string; inputSchema?: string; responseType: string }

export function readActionContractDeclarations(source: string): ContractDeclaration[] {
  const sourceFile = ts.createSourceFile('contracts.ts', source, ts.ScriptTarget.Latest, true)
  const contracts: ContractDeclaration[] = []

  function visit(node: ts.Node) {
    if (ts.isPropertyAssignment(node)) {
      const call = node.initializer
      if (ts.isCallExpression(call) && ts.isCallExpression(call.expression)) {
        const factory = call.expression.expression
        const config = call.arguments[0]
        if (
          ts.isIdentifier(factory) &&
          ['definePublicActionContract', 'defineProtectedActionContract'].includes(factory.text) &&
          config &&
          ts.isObjectLiteralExpression(config) &&
          (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
        ) {
          const properties = config.properties.filter(ts.isPropertyAssignment)
          const name = properties.find(property => property.name.getText(sourceFile) === 'name')?.initializer
          const schema = properties.find(property => property.name.getText(sourceFile) === 'inputSchema')?.initializer
          const responseType = properties.find(property => property.name.getText(sourceFile) === 'responseType')?.initializer
          if (name && ts.isStringLiteralLike(name)) {
            contracts.push({
              key: node.name.text,
              name: name.text,
              responseType: responseType ? (ts.isStringLiteralLike(responseType) ? responseType.text : 'unknown') : 'json',
              ...(schema && ts.isIdentifier(schema) ? { inputSchema: schema.text } : {}),
            })
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return contracts
}
