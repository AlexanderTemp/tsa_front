import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { planCrud } from '../scripts/_shared/generators/crud'
import { endpointActionTemplate } from '../scripts/_shared/generators/endpoint-action'
import { createWorkspace } from '../scripts/_shared/generators/workspace'
import { describeNbaseEndpoint } from '../scripts/_shared/nbase-endpoints'
import type { OpenApiDocument } from '../src/dev/contract-checker/core/openapi-contract'
import { emitSchemaFile } from '../src/dev/form-builder/core/emit-schema'
import { formSpecSchema } from '../src/dev/form-builder/core/form-spec'
import { buildRuntimeSchema } from '../src/dev/form-builder/core/runtime-schema'

const formatFormSpec = formSpecSchema.parse({
  action: { access: 'protected', enabled: false, name: 'submit-format-regression', permissions: [], roles: [] },
  feature: 'generator-regression',
  items: [
    {
      defaultValue: '',
      id: 'email',
      inputType: 'email',
      kind: 'text',
      label: 'Correo',
      maxLength: 254,
      name: 'email',
      required: true,
      span: { base: 12 },
      trim: true,
    },
    {
      defaultValue: '',
      id: 'website',
      inputType: 'url',
      kind: 'text',
      label: 'Sitio web',
      maxLength: 500,
      name: 'website',
      required: true,
      span: { base: 12 },
      trim: true,
    },
  ],
  name: 'formats',
  rules: [],
  submitLabel: 'Enviar',
  title: 'Formatos',
  version: 1,
})

const runtimeFormatSchema = buildRuntimeSchema(formatFormSpec)

const textField = (name: string, inputType: string, extra: object = {}) => ({
  defaultValue: '',
  id: name,
  inputType,
  kind: 'text',
  label: name,
  maxLength: 120,
  name,
  required: true,
  span: { base: 12 },
  trim: true,
  ...extra,
})

const validatorFormatSpec = formSpecSchema.parse({
  action: { access: 'protected', enabled: false, name: 'submit-validator-formats', permissions: [], roles: [] },
  feature: 'generator-regression',
  items: [
    textField('celular', 'mobileBo'),
    textField('codigo', 'digits'),
    textField('sigla', 'alphanumeric'),
    textField('instructorId', 'uuid'),
    textField('interno', 'mobileBo', { pattern: { message: 'Usa 8 dígitos.', source: '^\\d{8}$' } }),
    textField('fecha', 'date'),
    textField('ascii', 'ascii'),
    textField('tarjeta', 'creditCard'),
    textField('ulid', 'ulid'),
    textField('hash', 'sha256'),
    textField('imagen', 'dataUri', { maxLength: 500 }),
    {
      autoComplete: 'new-password',
      id: 'clave',
      kind: 'password',
      label: 'Clave',
      name: 'clave',
      required: true,
      span: { base: 12 },
      strongPassword: true,
    },
  ],
  name: 'validator-formats',
  rules: [],
  submitLabel: 'Enviar',
  title: 'Formatos de validator',
  version: 1,
})

type ParseableSchema = { safeParse(data: unknown): { success: boolean } }

const openApiFixture = {
  openapi: '3.0.3',
  info: { title: 'Generator formats fixture', version: '1.0.0' },
  paths: {
    '/api/v1/instructors': {
      get: {
        responses: {
          '200': {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/InstructorListDto' },
              },
            },
          },
        },
        security: [{}],
      },
      post: {
        requestBody: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateInstructorDto' },
            },
          },
        },
        responses: {
          '201': {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/InstructorDto' },
              },
            },
          },
        },
        security: [{}],
      },
    },
  },
  components: {
    schemas: {
      // biome-ignore lint/style/useNamingConvention: los nombres de componentes OpenAPI siguen el nombre del DTO.
      CreateInstructorDto: {
        properties: {
          email: { format: 'email', type: 'string' },
          website: { format: 'uri', type: 'string' },
        },
        required: ['email', 'website'],
        type: 'object',
      },
      // biome-ignore lint/style/useNamingConvention: los nombres de componentes OpenAPI siguen el nombre del DTO.
      InstructorDto: {
        properties: {
          email: { format: 'email', type: 'string' },
          id: { type: 'string' },
        },
        required: ['id', 'email'],
        type: 'object',
      },
      // biome-ignore lint/style/useNamingConvention: los nombres de componentes OpenAPI siguen el nombre del DTO.
      InstructorListDto: {
        properties: {
          items: { items: { $ref: '#/components/schemas/InstructorDto' }, type: 'array' },
          meta: { type: 'object' },
        },
        required: ['items', 'meta'],
        type: 'object',
      },
    },
  },
} as unknown as OpenApiDocument

describe('formatos del generador', () => {
  test('los schemas de ejecución y emitido aceptan y rechazan los mismos correos y URL', async () => {
    const generatedDirectory = mkdtempSync(path.join(import.meta.dir, '../shared/schemas/.generator-formats-'))

    try {
      const generatedSchemaFile = path.join(generatedDirectory, 'formats-form.schema.ts')
      writeFileSync(generatedSchemaFile, emitSchemaFile(formatFormSpec))
      const generatedModule = (await import(generatedSchemaFile)) as Record<string, ParseableSchema>
      const generatedFormatSchema = generatedModule.formatsFormSchema
      expect(generatedFormatSchema).toBeDefined()

      const schemas = [runtimeFormatSchema, generatedFormatSchema]
      const acceptedInputs = [
        { email: '"jane.doe"@example.com', website: 'HTTP://example.com' },
        { email: 'persona@bücher.de', website: 'HTTPS://example.com' },
      ]
      const rejectedInputs = [
        { email: 'not-an-email', website: 'HTTPS://example.com' },
        { email: 'person@@example.com', website: 'HTTP://example.com' },
        { email: 'persona@example.com', website: 'ftp://example.com' },
        { email: 'persona@example.com', website: 'not a url' },
      ]

      for (const input of acceptedInputs) {
        const results = schemas.map(schema => schema.safeParse(input).success)
        expect(results).toEqual([true, true])
      }

      for (const input of rejectedInputs) {
        const results = schemas.map(schema => schema.safeParse(input).success)
        expect(results).toEqual([false, false])
      }
    } finally {
      rmSync(generatedDirectory, { force: true, recursive: true })
    }
  })

  test('los formatos de validator se aplican igual en la vista previa y en el schema emitido', async () => {
    const generatedDirectory = mkdtempSync(path.join(import.meta.dir, '../shared/schemas/.generator-formats-'))

    try {
      const source = emitSchemaFile(validatorFormatSpec)
      expect(source).toContain(
        "import { isValidAlphanumeric, isValidAscii, isValidBoliviaMobile, isValidCreditCard, isValidDataUri, isValidDate, isValidDigits, isValidSha256, isValidStrongPassword, isValidUlid, isValidUuid } from '../core/string-formats'"
      )

      const generatedSchemaFile = path.join(generatedDirectory, 'validator-formats-form.schema.ts')
      writeFileSync(generatedSchemaFile, source)
      const generatedModule = (await import(generatedSchemaFile)) as Record<string, ParseableSchema>
      const schemas = [buildRuntimeSchema(validatorFormatSpec), generatedModule.validatorFormatsFormSchema]
      const valid = {
        celular: '+59171234567',
        codigo: '0123',
        instructorId: '8f14e45f-ceea-467f-a9b5-2c5b3a1f0e11',
        interno: '81234567',
        sigla: 'Ñandú2024',
        fecha: '29/02/2024',
        ascii: 'Hola mundo 123!',
        tarjeta: '4111 1111 1111 1111',
        ulid: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
        hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        imagen: 'data:image/png;base64,iVBORw0KGgo=',
        clave: 'Admin123!',
      }

      expect(schemas.map(schema => schema.safeParse(valid).success)).toEqual([true, true])

      for (const invalid of [
        { celular: '81234567' },
        { celular: '+591 71234567' },
        { codigo: '12.5' },
        { sigla: 'abc 123' },
        { instructorId: 'not-a-uuid' },
        { interno: '7123456' },
        { fecha: '29/02/2023' },
        { fecha: '2024-12-31' },
        { ascii: 'Peña' },
        { tarjeta: '4111111111111112' },
        { ulid: 'not-a-ulid' },
        { hash: 'abc' },
        { imagen: 'image/png;base64,abc' },
        { clave: 'Contraseña1' },
      ]) {
        expect(schemas.map(schema => schema.safeParse({ ...valid, ...invalid }).success)).toEqual([false, false])
      }
    } finally {
      rmSync(generatedDirectory, { force: true, recursive: true })
    }
  })

  test('planCrud y endpointActionTemplate importan los validadores requeridos por OpenAPI', () => {
    const fixtureRoot = mkdtempSync(path.join(tmpdir(), 'generator-formats-openapi-'))

    try {
      mkdirSync(path.join(fixtureRoot, 'src/features/capacitaciones'), { recursive: true })
      mkdirSync(path.join(fixtureRoot, 'server/generated'), { recursive: true })
      writeFileSync(path.join(fixtureRoot, 'src/features/capacitaciones/manifest.tsx'), 'export default {}\n')
      writeFileSync(path.join(fixtureRoot, 'server/generated/nbase-openapi.json'), JSON.stringify(openApiFixture))

      const workspace = createWorkspace(fixtureRoot)
      planCrud(workspace, 'capacitaciones', {
        columns: [],
        endpoint: '/instructors',
        form: { create: true, name: 'instructor-regression' },
        managePermissions: [],
        name: 'instructor-regression',
        page: null,
        permissions: [],
        roles: [],
        title: 'Instructores',
      })

      const files = new Map(workspace.changes().map(({ path: filePath, content }) => [filePath, content]))
      const crudSchema = files.get('shared/schemas/capacitaciones/instructor-regression-crud.schema.ts') ?? ''
      const formSchema = files.get('shared/schemas/capacitaciones/instructor-regression-form.schema.ts') ?? ''
      expect(crudSchema).toContain("import { isValidEmail } from '../core/string-formats'")
      expect(crudSchema).toContain('email: z.string().refine(isValidEmail)')
      expect(formSchema).toContain("import { isValidEmail, isValidHttpUrl } from '../core/string-formats'")
      expect(formSchema).toContain('isValidHttpUrl(value)')

      const endpoint = describeNbaseEndpoint(openApiFixture, 'POST /instructors')
      const action = endpointActionTemplate(openApiFixture, endpoint, {
        actionName: 'create-instructor',
        contractsConstName: 'capacitacionesActionContracts',
        featureDirectoryName: 'capacitaciones',
      })
      expect(action.schema).toContain("import { isValidEmail } from '../core/string-formats'")
      expect(action.schema).toContain('email: z.string().refine(isValidEmail)')
    } finally {
      rmSync(fixtureRoot, { force: true, recursive: true })
    }
  })
})
