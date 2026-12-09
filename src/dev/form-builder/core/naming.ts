import type { FormSpec } from './form-spec'

export function toKebabCase(value: string) {
  return value
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

export function toPascalCase(value: string) {
  return toKebabCase(value)
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

export function toCamelCase(value: string) {
  const pascalCase = toPascalCase(value)
  return pascalCase.charAt(0).toLowerCase() + pascalCase.slice(1)
}

export function toFieldName(label: string) {
  const ascii = label.normalize('NFD').replace(/[̀-ͯ]/g, '')
  const name = toCamelCase(ascii).replace(/^[0-9]+/, '')
  return name || 'campo'
}

export function normalizeFormName(value: string) {
  const kebabCase = toKebabCase(value)
  return kebabCase.endsWith('-form') ? kebabCase.slice(0, -'-form'.length) : kebabCase
}

export function formOptionsModulePath(formName: string) {
  return `lib/${normalizeFormName(formName)}-options.ts`
}

export function getFormNames(spec: Pick<FormSpec, 'action' | 'feature' | 'name'>) {
  const formName = normalizeFormName(spec.name)
  const actionKey = toCamelCase(spec.action.name)

  return {
    actionHelperName: `${actionKey}Action`,
    actionKey,
    componentName: `${toPascalCase(spec.feature)}${toPascalCase(formName)}Form`,
    defaultsName: `${toCamelCase(formName)}FormDefaults`,
    featureKey: toCamelCase(spec.feature),
    formName,
    inputTypeName: `${toPascalCase(formName)}FormInput`,
    payloadFunctionName: `to${toPascalCase(formName)}FormPayload`,
    recordTypeName: `${toPascalCase(formName)}FormRecord`,
    schemaName: `${toCamelCase(formName)}FormSchema`,
    valuesFunctionName: `to${toPascalCase(formName)}FormValues`,
    paths: {
      clientActions: `src/features/${spec.feature}/lib/${spec.feature}.actions.ts`,
      component: `src/features/${spec.feature}/components/${formName}-form.tsx`,
      contracts: `shared/contracts/${spec.feature}.contracts.ts`,
      schema: `shared/schemas/${spec.feature}/${formName}-form.schema.ts`,
      serverActions: `server/actions/${spec.feature}/${spec.feature}.actions.ts`,
      spec: `src/features/${spec.feature}/forms/${formName}.form.json`,
    },
  }
}

export type FormNames = ReturnType<typeof getFormNames>
