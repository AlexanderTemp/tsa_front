import { describe, expect, test } from 'bun:test'
import { actionUsage, componentUsage, modalUsage, requiredProps } from '../scripts/_shared/component-usage'

const file = 'src/features/reports/components/report-table.tsx'

describe('código para usar un componente', () => {
  test('lee las props obligatorias del tipo declarado en el mismo archivo', () => {
    const source = `type ReportTableProps = { rows: Row[]; title?: string }
interface Options { mode: string; size?: number }
export function ReportTable({ rows }: ReportTableProps) { return null }
export function WithInterface(props: Options) { return null }
export function Inline({ id }: { id: string; note?: string }) { return null }
export function Optional(props: ReportTableProps = { rows: [] }) { return null }
export function Imported(props: ExternalProps) { return null }
export function NoProps() { return null }`

    expect(requiredProps(file, source, 'ReportTable')).toEqual(['rows'])
    expect(requiredProps(file, source, 'WithInterface')).toEqual(['mode'])
    expect(requiredProps(file, source, 'Inline')).toEqual(['id'])
    expect(requiredProps(file, source, 'Optional')).toEqual([])
    expect(requiredProps(file, source, 'NoProps')).toEqual([])
    expect(requiredProps(file, source, 'Imported')).toBeNull()
    expect(requiredProps(file, source, 'Missing')).toBeNull()
  })

  test('un componente se usa con sus props obligatorias', () => {
    expect(componentUsage(file, 'export function ReportTable({ rows }: { rows: Row[] }) {}', 'ReportTable')).toEqual({
      code: '<ReportTable rows={rows} />',
      imports: "import { ReportTable } from '@/features/reports/components/report-table'",
    })
  })

  test('un modal se abre con su helper', () => {
    const modal = 'src/features/reports/modals/detail.modal.tsx'

    expect(modalUsage(modal, 'type P = { id: string }\nexport function openReportsDetailModal(props: P) {}')?.code).toBe(
      'openReportsDetailModal({ id })'
    )
    expect(modalUsage(modal, 'export function openReportsDetailModal(props: P = {}, options?: O) {}')).toEqual({
      code: 'openReportsDetailModal()',
      imports: "import { openReportsDetailModal } from '@/features/reports/modals/detail.modal'",
    })
    expect(modalUsage(modal, 'export default defineFeatureModal({})')).toBeUndefined()
  })

  test('una action de carga de tabla va en useDataTable y las demás se llaman con su entrada', () => {
    const lib = 'src/features/reports/lib/reports.actions.ts'

    expect(actionUsage(lib, 'loadReportsTableAction', 'TableFetch', true)).toEqual({
      code: 'const table = useDataTable({ fetchAction: loadReportsTableAction })',
      imports:
        "import { loadReportsTableAction } from '@/features/reports/lib/reports.actions'\n" +
        "import { useDataTable } from '@/shared/hooks/use-data-table'",
    })
    expect(actionUsage(lib, 'saveReportAction', 'TableMutation', true).code).toBe('const result = await saveReportAction(input)')
    expect(actionUsage(lib, 'loadOptionsAction', 'Server', false).code).toBe('const result = await loadOptionsAction()')
  })
})
