import { describe, expect, test } from 'bun:test'
import { createContractCrudForm } from '../scripts/_shared/generators/crud'
import { describeCrudResource, type NbaseCrudResource } from '../scripts/_shared/nbase-endpoints'
import type { OpenApiDocument } from '../src/dev/contract-checker/core/openapi-contract'

const resource = {
  create: true,
  createBody: {
    dto: 'CreateCourseDto',
    fields: [
      { name: 'syllabusUrl', nullable: false, required: false, schema: { format: 'uri', maxLength: 500, type: 'string' } },
      { name: 'contactEmail', nullable: false, required: false, schema: { format: 'email', maxLength: 300, type: 'string' } },
      { name: 'summary', nullable: false, required: false, schema: { maxLength: 1000, type: 'string' } },
    ],
  },
  path: '/courses',
} as unknown as NbaseCrudResource

describe('formulario base del CRUD', () => {
  test('un enlace o un correo largos siguen siendo campos de una línea; el texto largo es un área de texto', () => {
    const form = createContractCrudForm(resource, 'capacitaciones', 'curso')
    const types = Object.fromEntries(
      form.items.flatMap(item => ('name' in item ? [[item.name, 'inputType' in item ? `${item.kind}:${item.inputType}` : item.kind]] : []))
    )

    expect(types).toEqual({ contactEmail: 'text:email', summary: 'textarea', syllabusUrl: 'text:url' })
  })
})

const listedDocument = {
  openapi: '3.0.0',
  paths: {
    '/api/v1/courses': {
      get: {
        responses: {
          '200': {
            content: {
              'application/json': {
                schema: {
                  properties: { items: { items: { $ref: '#/components/schemas/course' }, type: 'array' }, meta: { type: 'object' } },
                  type: 'object',
                },
              },
            },
          },
        },
      },
      post: {
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/createCourse' } } } },
        responses: { '201': {} },
      },
    },
  },
  components: {
    schemas: {
      category: { enum: ['DATOS', 'DISENO'], type: 'string' },
      course: {
        properties: {
          category: { allOf: [{ $ref: '#/components/schemas/category' }], nullable: true, title: 'Categoría' },
          id: { type: 'string' },
          startDate: { format: 'date', title: 'Fecha de inicio', type: 'string' },
        },
        type: 'object',
      },
      createCourse: {
        properties: { category: { allOf: [{ $ref: '#/components/schemas/category' }], title: 'Categoría' } },
        required: ['category'],
        type: 'object',
      },
    },
  },
} as unknown as OpenApiDocument

test('las etiquetas salen del title del contrato, también en los enums con nombre', () => {
  const course = describeCrudResource(listedDocument, '/courses')

  expect(course.columns.map(column => [column.name, column.label, column.nullable])).toEqual([
    ['category', 'Categoría', true],
    ['startDate', 'Fecha de inicio', false],
  ])
  expect(createContractCrudForm(course, 'capacitaciones', 'curso').items).toContainEqual(
    expect.objectContaining({ kind: 'select', label: 'Categoría', name: 'category' })
  )
})
