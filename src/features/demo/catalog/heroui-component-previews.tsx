import {
  Accordion,
  Alert,
  AlertDialog,
  Autocomplete,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  Card,
  Checkbox,
  CheckboxGroup,
  Chip,
  CloseButton,
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  ComboBox,
  DateField,
  DatePicker,
  DateRangePicker,
  Description,
  Disclosure,
  DisclosureGroup,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorMessage,
  FieldError,
  Fieldset,
  Form,
  Header,
  Input,
  InputGroup,
  InputOTP,
  Kbd,
  Label,
  Link,
  ListBox,
  Menu,
  Meter,
  Modal,
  NumberField,
  Pagination,
  Popover,
  ProgressBar,
  ProgressCircle,
  parseColor,
  Radio,
  RadioGroup,
  RangeCalendar,
  ScrollShadow,
  SearchField,
  Select,
  Separator,
  Skeleton,
  Slider,
  Spinner,
  Surface,
  Switch,
  Table,
  Tabs,
  Tag,
  TagGroup,
  TextArea,
  TextField,
  TimeField,
  Toast,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
} from '@heroui/react'
import { parseDate, parseTime } from '@internationalized/date'
import type { ReactNode } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

type PreviewRenderer = () => ReactNode

const catalogDate = parseDate('2026-05-08')
const catalogEndDate = parseDate('2026-05-12')
const catalogTime = parseTime('14:30')
const coralColor = parseColor('#ff6b5a')
const amberColor = parseColor('#f59e0b')
const greenColor = parseColor('#22c55e')
const cyanColor = parseColor('#38bdf8')
const violetColor = parseColor('#a855f7')
const colorOptions = [coralColor, amberColor, greenColor, cyanColor, violetColor]

const optionItems = [
  { id: 'button', label: 'Button' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'forms', label: 'Formularios' },
]

const heroUIPreviewEntries: Array<[string, PreviewRenderer]> = [
  [
    'Accordion',
    () => (
      <Accordion defaultExpandedKeys={['theme']} variant="surface">
        <Accordion.Item id="theme">
          <Accordion.Heading>
            <Accordion.Trigger>
              Tema visual
              <Accordion.Indicator />
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel>
            <Accordion.Body>Tokens, radios y estados base.</Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item id="density">
          <Accordion.Heading>
            <Accordion.Trigger>
              Densidad
              <Accordion.Indicator />
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel>
            <Accordion.Body>Layout compacto para paneles operativos.</Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
  ],
  [
    'Alert',
    () => (
      <Alert status="warning">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Tokens pendientes</Alert.Title>
          <Alert.Description>Referencia de contraste para feedback sobre la capa base.</Alert.Description>
        </Alert.Content>
      </Alert>
    ),
  ],
  [
    'AlertDialog',
    () => (
      <AlertDialog>
        <AlertDialog.Trigger className="inline-flex h-8 items-center rounded-md border border-danger/35 px-3 text-sm font-medium text-danger">
          Confirmar acción
        </AlertDialog.Trigger>
        <AlertDialog.Backdrop variant="opaque">
          <AlertDialog.Container size="sm">
            <AlertDialog.Dialog aria-label="Confirmar acción">
              <AlertDialog.Header>
                <AlertDialog.Icon status="danger" />
                <AlertDialog.Heading>Confirmar acción</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>Esta acción revisa los estilos de confirmación crítica.</AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="secondary">
                  Cancelar
                </Button>
                <Button variant="danger">Confirmar</Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    ),
  ],
  [
    'Autocomplete',
    () => (
      <Autocomplete defaultSelectedKey="button" fullWidth>
        <Label>Componente</Label>
        <Autocomplete.Trigger>
          <Autocomplete.Value />
          <Autocomplete.ClearButton aria-label="Limpiar selección" />
          <Autocomplete.Indicator />
        </Autocomplete.Trigger>
        <Autocomplete.Popover>
          <Autocomplete.Filter>
            <ListBox>
              {optionItems.map(item => (
                <ListBox.Item id={item.id} key={item.id} textValue={item.label}>
                  {item.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Autocomplete.Filter>
        </Autocomplete.Popover>
      </Autocomplete>
    ),
  ],
  [
    'Avatar',
    () => (
      <div className="flex items-center gap-3">
        <Avatar>
          <Avatar.Fallback>AD</Avatar.Fallback>
        </Avatar>
        <div className="min-w-0">
          <Typography.Paragraph size="sm" weight="semibold" truncate={true}>
            Admin UI
          </Typography.Paragraph>
          <Typography.Paragraph size="xs" color="muted" truncate={true}>
            fallback visual
          </Typography.Paragraph>
        </div>
      </div>
    ),
  ],
  [
    'Badge',
    () => (
      <div className="flex justify-center">
        <Badge.Anchor>
          <Button aria-label="Notificaciones" isIconOnly size="sm" variant="outline">
            <AppIcon icon={appIcons.object.bell} size={15} />
          </Button>
          <Badge color="danger" size="sm">
            4
          </Badge>
        </Badge.Anchor>
      </div>
    ),
  ],
  [
    'Breadcrumbs',
    () => (
      <Breadcrumbs>
        <Breadcrumbs.Item href="#">Dashboard</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">Visual</Breadcrumbs.Item>
        <Breadcrumbs.Item>Componentes</Breadcrumbs.Item>
      </Breadcrumbs>
    ),
  ],
  [
    'Button',
    () => (
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="primary">
          Guardar
        </Button>
        <Button size="sm" variant="secondary">
          Revisar
        </Button>
        <Button aria-label="Configurar" isIconOnly size="sm" variant="outline">
          <AppIcon icon={appIcons.action.settings} size={15} />
        </Button>
      </div>
    ),
  ],
  [
    'ButtonGroup',
    () => (
      <ButtonGroup aria-label="Periodo" size="sm" variant="outline">
        <Button>Dia</Button>
        <Button>Semana</Button>
        <Button>Mes</Button>
      </ButtonGroup>
    ),
  ],
  ['Calendar', () => <CalendarPreview />],
  [
    'Card',
    () => (
      <Card>
        <Card.Header>
          <Card.Title>Módulo visual</Card.Title>
        </Card.Header>
        <Card.Content>
          <Typography.Paragraph size="xs" color="muted">
            Contenedor HeroUI para revisar radios, sombras y bordes.
          </Typography.Paragraph>
        </Card.Content>
        <Card.Footer>
          <Button size="sm" variant="secondary">
            Revisar
          </Button>
        </Card.Footer>
      </Card>
    ),
  ],
  [
    'Checkbox',
    () => (
      <Checkbox defaultSelected>
        <Checkbox.Content>
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Label>Activo</Label>
        </Checkbox.Content>
        <Description>Selección individual.</Description>
      </Checkbox>
    ),
  ],
  [
    'CheckboxGroup',
    () => (
      <CheckboxGroup aria-label="Capas" defaultValue={['visual']}>
        <Label>Capas</Label>
        <Checkbox value="visual">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>Visual</Label>
          </Checkbox.Content>
        </Checkbox>
        <Checkbox value="datos">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>Datos</Label>
          </Checkbox.Content>
        </Checkbox>
      </CheckboxGroup>
    ),
  ],
  [
    'Chip',
    () => (
      <div className="flex flex-wrap gap-2">
        <Chip color="success" variant="soft">
          Estable
        </Chip>
        <Chip color="warning" variant="soft">
          Revisar
        </Chip>
        <Chip color="danger" variant="soft">
          Crítico
        </Chip>
      </div>
    ),
  ],
  ['CloseButton', () => <CloseButton aria-label="Cerrar panel" />],
  [
    'ColorArea',
    () => (
      <ColorArea aria-label="Área de color" defaultValue={coralColor}>
        <ColorArea.Thumb />
      </ColorArea>
    ),
  ],
  [
    'ColorField',
    () => (
      <ColorField defaultValue={coralColor} fullWidth>
        <Label>Hex</Label>
        <ColorField.Group fullWidth>
          <ColorField.Prefix>
            <ColorSwatch color={coralColor} size="sm" />
          </ColorField.Prefix>
          <ColorField.Input />
        </ColorField.Group>
      </ColorField>
    ),
  ],
  [
    'ColorPicker',
    () => (
      <ColorPicker aria-label="Seleccionar color" defaultValue={coralColor}>
        <ColorPicker.Trigger aria-label="Seleccionar color">
          <ColorSwatch color={coralColor} size="md" />
        </ColorPicker.Trigger>
        <ColorPicker.Popover>
          <div className="grid w-56 gap-3 p-3">
            <ColorArea aria-label="Área de color" defaultValue={coralColor}>
              <ColorArea.Thumb />
            </ColorArea>
            <ColorSlider aria-label="Tono" channel="hue" colorSpace="hsl" defaultValue={coralColor}>
              <ColorSlider.Track>
                <ColorSlider.Thumb />
              </ColorSlider.Track>
            </ColorSlider>
          </div>
        </ColorPicker.Popover>
      </ColorPicker>
    ),
  ],
  [
    'ColorSlider',
    () => (
      <ColorSlider aria-label="Tono" channel="hue" colorSpace="hsl" defaultValue={coralColor}>
        <ColorSlider.Output />
        <ColorSlider.Track>
          <ColorSlider.Thumb />
        </ColorSlider.Track>
      </ColorSlider>
    ),
  ],
  ['ColorSwatch', () => <ColorSwatch color={coralColor} size="lg" />],
  [
    'ColorSwatchPicker',
    () => (
      <ColorSwatchPicker aria-label="Paleta" defaultValue={coralColor}>
        {colorOptions.map(color => (
          <ColorSwatchPicker.Item color={color} key={color.toString('hex')}>
            <ColorSwatchPicker.Swatch />
            <ColorSwatchPicker.Indicator />
          </ColorSwatchPicker.Item>
        ))}
      </ColorSwatchPicker>
    ),
  ],
  [
    'ComboBox',
    () => (
      <ComboBox defaultInputValue="Formularios" fullWidth>
        <Label>Módulo</Label>
        <ComboBox.InputGroup>
          <Input aria-label="Módulo" />
          <ComboBox.Trigger />
        </ComboBox.InputGroup>
        <ComboBox.Popover>
          <ListBox>
            {optionItems.map(item => (
              <ListBox.Item id={item.id} key={item.id} textValue={item.label}>
                {item.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </ComboBox.Popover>
      </ComboBox>
    ),
  ],
  [
    'DateField',
    () => (
      <DateField defaultValue={catalogDate} fullWidth>
        <Label>Fecha</Label>
        <DateField.Group fullWidth>
          <DateField.Input>{segment => <DateField.Segment segment={segment} />}</DateField.Input>
        </DateField.Group>
      </DateField>
    ),
  ],
  [
    'DatePicker',
    () => (
      <DatePicker className="w-full max-w-55" defaultValue={catalogDate}>
        <Label>Fecha de entrega</Label>
        <DateField.Group fullWidth>
          <DateField.Input>{segment => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <DatePicker.Trigger>
              <DatePicker.TriggerIndicator />
            </DatePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <DatePicker.Popover className="max-w-none! w-68">
          <Calendar aria-label="Fecha de entrega" className="w-full max-w-none">
            <Calendar.Header>
              <Calendar.YearPickerTrigger>
                <Calendar.YearPickerTriggerHeading />
                <Calendar.YearPickerTriggerIndicator />
              </Calendar.YearPickerTrigger>
              <Calendar.NavButton slot="previous" />
              <Calendar.NavButton slot="next" />
            </Calendar.Header>
            <Calendar.Grid>
              <Calendar.GridHeader>{day => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
              <Calendar.GridBody>{date => <Calendar.Cell date={date} />}</Calendar.GridBody>
            </Calendar.Grid>
            <Calendar.YearPickerGrid>
              <Calendar.YearPickerGridBody>{({ year }) => <Calendar.YearPickerCell year={year} />}</Calendar.YearPickerGridBody>
            </Calendar.YearPickerGrid>
          </Calendar>
        </DatePicker.Popover>
      </DatePicker>
    ),
  ],
  [
    'DateRangePicker',
    () => (
      <DateRangePicker className="w-full max-w-65" defaultValue={{ end: catalogEndDate, start: catalogDate }}>
        <Label>Rango</Label>
        <DateField.Group fullWidth>
          <DateField.Input slot="start">{segment => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateRangePicker.RangeSeparator />
          <DateField.Input slot="end">{segment => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <DateRangePicker.Trigger>
              <DateRangePicker.TriggerIndicator />
            </DateRangePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <DateRangePicker.Popover className="max-w-none! w-68">
          <RangeCalendar aria-label="Rango" className="w-full max-w-none">
            <RangeCalendar.Header>
              <RangeCalendar.YearPickerTrigger>
                <RangeCalendar.YearPickerTriggerHeading />
                <RangeCalendar.YearPickerTriggerIndicator />
              </RangeCalendar.YearPickerTrigger>
              <RangeCalendar.NavButton slot="previous" />
              <RangeCalendar.NavButton slot="next" />
            </RangeCalendar.Header>
            <RangeCalendar.Grid>
              <RangeCalendar.GridHeader>{day => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
              <RangeCalendar.GridBody>{date => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
            </RangeCalendar.Grid>
            <RangeCalendar.YearPickerGrid>
              <RangeCalendar.YearPickerGridBody>
                {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
              </RangeCalendar.YearPickerGridBody>
            </RangeCalendar.YearPickerGrid>
          </RangeCalendar>
        </DateRangePicker.Popover>
      </DateRangePicker>
    ),
  ],
  ['Description', () => <Description>Texto secundario con el tono base para formularios y ayuda contextual.</Description>],
  [
    'Disclosure',
    () => (
      <Disclosure className="w-full" defaultExpanded>
        <Disclosure.Heading>
          <Disclosure.Trigger className="flex w-full items-center gap-2 text-start text-sm font-medium">
            Filtros avanzados
            <Disclosure.Indicator />
          </Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="text-sm text-muted">Estado expandido con contenido real del disclosure.</Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    ),
  ],
  [
    'DisclosureGroup',
    () => (
      <DisclosureGroup>
        <Disclosure defaultExpanded id="general">
          <Disclosure.Heading>
            <Disclosure.Trigger>
              General
              <Disclosure.Indicator />
            </Disclosure.Trigger>
          </Disclosure.Heading>
          <Disclosure.Content>
            <Disclosure.Body>Opciones generales.</Disclosure.Body>
          </Disclosure.Content>
        </Disclosure>
        <Disclosure id="advanced">
          <Disclosure.Heading>
            <Disclosure.Trigger>
              Avanzado
              <Disclosure.Indicator />
            </Disclosure.Trigger>
          </Disclosure.Heading>
          <Disclosure.Content>
            <Disclosure.Body>Opciones avanzadas.</Disclosure.Body>
          </Disclosure.Content>
        </Disclosure>
      </DisclosureGroup>
    ),
  ],
  [
    'Drawer',
    () => (
      <Drawer>
        <Drawer.Trigger className="inline-flex h-8 items-center rounded-md border border-default/55 px-3 text-sm font-medium text-foreground">
          Abrir drawer
        </Drawer.Trigger>
        <Drawer.Backdrop>
          <Drawer.Content placement="right">
            <Drawer.Dialog aria-label="Panel lateral">
              <Drawer.Header>
                <Drawer.Heading>Panel lateral</Drawer.Heading>
                <Drawer.CloseTrigger />
              </Drawer.Header>
              <Drawer.Body>Contenido secundario montado en Drawer.</Drawer.Body>
              <Drawer.Footer>
                <Button size="sm" variant="secondary">
                  Cerrar
                </Button>
              </Drawer.Footer>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>
    ),
  ],
  [
    'Dropdown',
    () => (
      <Dropdown>
        <Dropdown.Trigger className="inline-flex h-8 items-center rounded-md border border-default/55 px-3 text-sm font-medium text-foreground">
          Acciones
        </Dropdown.Trigger>
        <Dropdown.Popover>
          <Dropdown.Menu aria-label="Menu de ejemplo">
            <Dropdown.Item id="new" textValue="Nuevo módulo">
              Nuevo módulo
            </Dropdown.Item>
            <Dropdown.Item id="filter" textValue="Filtrar vista">
              Filtrar vista
            </Dropdown.Item>
            <Dropdown.Item id="copy" textValue="Copiar enlace">
              Copiar enlace
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    ),
  ],
  [
    'EmptyState',
    () => (
      <EmptyState className="text-center">
        <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <AppIcon icon={appIcons.object.file} size={19} />
        </div>
        <Typography.Paragraph size="sm" weight="semibold">
          Sin registros
        </Typography.Paragraph>
        <Typography.Paragraph size="xs" color="muted">
          Estado vacío con lectura compacta.
        </Typography.Paragraph>
      </EmptyState>
    ),
  ],
  ['ErrorMessage', () => <ErrorMessage>El identificador debe tener al menos 8 caracteres.</ErrorMessage>],
  [
    'FieldError',
    () => (
      <TextField isInvalid>
        <Label>Correo</Label>
        <Input placeholder="usuario@" />
        <FieldError>Escribe un correo valido.</FieldError>
      </TextField>
    ),
  ],
  [
    'Fieldset',
    () => (
      <Fieldset>
        <Fieldset.Legend>Credenciales</Fieldset.Legend>
        <Fieldset.Group>
          <TextField>
            <Label>Usuario</Label>
            <Input placeholder="ADMINISTRADOR" />
          </TextField>
          <TextField>
            <Label>Clave</Label>
            <Input placeholder="123" type="password" />
          </TextField>
        </Fieldset.Group>
      </Fieldset>
    ),
  ],
  [
    'Form',
    () => (
      <Form className="grid gap-3" onSubmit={event => event.preventDefault()}>
        <TextField>
          <Label>Módulo</Label>
          <Input placeholder="Visual" />
        </TextField>
        <Button size="sm" type="submit" variant="primary">
          Guardar
        </Button>
      </Form>
    ),
  ],
  [
    'Header',
    () => (
      <Header>
        <Typography.Paragraph size="sm" weight="semibold">
          Encabezado de sección
        </Typography.Paragraph>
        <Typography.Paragraph size="xs" color="muted">
          Sublinea compacta del header.
        </Typography.Paragraph>
      </Header>
    ),
  ],
  ['Input', () => <Input aria-label="Nombre" placeholder="Módulo visual" />],
  [
    'InputGroup',
    () => (
      <InputGroup aria-label="Buscar componente" fullWidth>
        <InputGroup.Prefix>
          <AppIcon icon={appIcons.action.search} size={14} />
        </InputGroup.Prefix>
        <InputGroup.Input aria-label="Buscar componente" placeholder="HeroUI" />
        <InputGroup.Suffix>
          <Kbd>Ctrl K</Kbd>
        </InputGroup.Suffix>
      </InputGroup>
    ),
  ],
  [
    'InputOTP',
    () => (
      <InputOTP aria-label="Código de ejemplo" maxLength={4}>
        <InputOTP.Group>
          <InputOTP.Slot index={0} />
          <InputOTP.Slot index={1} />
          <InputOTP.Slot index={2} />
          <InputOTP.Slot index={3} />
        </InputOTP.Group>
      </InputOTP>
    ),
  ],
  [
    'Kbd',
    () => (
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
        comando rápido
      </div>
    ),
  ],
  [
    'Label',
    () => (
      <TextField>
        <Label>Nombre visible del campo</Label>
        <Input placeholder="Catálogo visual" />
      </TextField>
    ),
  ],
  [
    'Link',
    () => (
      <Link href="#">
        Documentación
        <AppIcon icon={appIcons.action.help} size={14} />
      </Link>
    ),
  ],
  [
    'ListBox',
    () => (
      <ListBox aria-label="Módulos base" defaultSelectedKeys={['dashboard']} selectionMode="single">
        <ListBox.Item id="dashboard" textValue="Dashboard">
          Dashboard
          <ListBox.ItemIndicator />
        </ListBox.Item>
        <ListBox.Item id="tables" textValue="Tablas">
          Tablas
          <ListBox.ItemIndicator />
        </ListBox.Item>
        <ListBox.Item id="forms" textValue="Formularios">
          Formularios
          <ListBox.ItemIndicator />
        </ListBox.Item>
      </ListBox>
    ),
  ],
  [
    'Menu',
    () => (
      <Menu aria-label="Menu de ejemplo">
        <Menu.Item id="new" textValue="Nuevo módulo">
          Nuevo módulo
        </Menu.Item>
        <Menu.Item id="filter" textValue="Filtrar vista">
          Filtrar vista
        </Menu.Item>
        <Menu.Item id="copy" textValue="Copiar enlace">
          Copiar enlace
        </Menu.Item>
      </Menu>
    ),
  ],
  [
    'Meter',
    () => (
      <Meter aria-label="Cobertura visual" value={72}>
        <Meter.Output />
        <Meter.Track>
          <Meter.Fill />
        </Meter.Track>
      </Meter>
    ),
  ],
  [
    'Modal',
    () => (
      <Modal>
        <Modal.Trigger className="inline-flex h-8 items-center rounded-md border border-default/55 px-3 text-sm font-medium text-foreground">
          Abrir modal
        </Modal.Trigger>
        <Modal.Backdrop>
          <Modal.Container size="sm">
            <Modal.Dialog aria-label="Editar módulo">
              <Modal.Header>
                <Modal.Icon>
                  <AppIcon icon={appIcons.page.docs} size={18} />
                </Modal.Icon>
                <Modal.Heading>Editar módulo</Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>
              <Modal.Body>Contenido enfocado dentro del modal.</Modal.Body>
              <Modal.Footer>
                <Button size="sm" slot="close" variant="secondary">
                  Cerrar
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    ),
  ],
  [
    'NumberField',
    () => (
      <NumberField defaultValue={10} fullWidth maxValue={50} minValue={1}>
        <Label>Filas por página</Label>
        <NumberField.Group>
          <NumberField.DecrementButton>-</NumberField.DecrementButton>
          <NumberField.Input />
          <NumberField.IncrementButton>+</NumberField.IncrementButton>
        </NumberField.Group>
      </NumberField>
    ),
  ],
  [
    'Pagination',
    () => (
      <Pagination aria-label="Paginación">
        <Pagination.Content>
          <Pagination.Item>
            <Pagination.Previous aria-label="Página anterior" className="w-9 px-0 md:w-8" isDisabled>
              <Pagination.PreviousIcon />
            </Pagination.Previous>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Link isActive onPress={() => undefined}>
              1
            </Pagination.Link>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Link onPress={() => undefined}>2</Pagination.Link>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Next aria-label="Página siguiente" className="w-9 px-0 md:w-8" onPress={() => undefined}>
              <Pagination.NextIcon />
            </Pagination.Next>
          </Pagination.Item>
        </Pagination.Content>
      </Pagination>
    ),
  ],
  [
    'Popover',
    () => (
      <Popover>
        <Popover.Trigger>
          <Button size="sm" variant="outline">
            Ver detalle
          </Button>
        </Popover.Trigger>
        <Popover.Content>
          <Popover.Dialog aria-label="Detalle del componente" className="max-w-60 p-3">
            <Typography.Paragraph size="sm">Contenido contextual del componente.</Typography.Paragraph>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    ),
  ],
  [
    'ProgressBar',
    () => (
      <ProgressBar aria-label="Progreso de carga" value={64}>
        <ProgressBar.Output />
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
    ),
  ],
  [
    'ProgressCircle',
    () => (
      <ProgressCircle aria-label="Sincronizando" value={68}>
        <ProgressCircle.Track>
          <ProgressCircle.TrackCircle />
          <ProgressCircle.FillCircle />
        </ProgressCircle.Track>
      </ProgressCircle>
    ),
  ],
  [
    'Radio',
    () => (
      <RadioGroup aria-label="Sistema" defaultValue="sistema">
        <Radio value="sistema">
          <Radio.Content>
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <Label>Sistema</Label>
          </Radio.Content>
        </Radio>
      </RadioGroup>
    ),
  ],
  [
    'RadioGroup',
    () => (
      <RadioGroup aria-label="Tema" defaultValue="dark">
        <Label>Tema</Label>
        <Radio value="dark">
          <Radio.Content>
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <Label>Oscuro</Label>
          </Radio.Content>
        </Radio>
        <Radio value="light">
          <Radio.Content>
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <Label>Claro</Label>
          </Radio.Content>
        </Radio>
      </RadioGroup>
    ),
  ],
  ['RangeCalendar', () => <RangeCalendarPreview />],
  [
    'ScrollShadow',
    () => (
      <ScrollShadow className="max-h-28 text-sm text-muted">
        <div className="grid gap-2 pr-3">
          <Typography.Paragraph>Dashboard principal</Typography.Paragraph>
          <Typography.Paragraph>Componentes base</Typography.Paragraph>
          <Typography.Paragraph>Formularios</Typography.Paragraph>
          <Typography.Paragraph>Tablas remotas</Typography.Paragraph>
          <Typography.Paragraph>Notificaciones</Typography.Paragraph>
          <Typography.Paragraph>Permisos</Typography.Paragraph>
        </div>
      </ScrollShadow>
    ),
  ],
  [
    'SearchField',
    () => (
      <SearchField aria-label="Buscar en catálogo" fullWidth>
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input aria-label="Buscar en catálogo" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
    ),
  ],
  [
    'Select',
    () => (
      <Select defaultSelectedKey="forms" fullWidth>
        <Label>Categoría</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {optionItems.map(item => (
              <ListBox.Item id={item.id} key={item.id} textValue={item.label}>
                {item.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
    ),
  ],
  ['Separator', () => <Separator />],
  [
    'Skeleton',
    () => (
      <div className="grid w-full gap-3">
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-10 w-full" />
      </div>
    ),
  ],
  [
    'Slider',
    () => (
      <Slider defaultValue={58}>
        <Label>Densidad</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
    ),
  ],
  ['Spinner', () => <Spinner aria-label="Cargando componentes" />],
  [
    'Surface',
    () => (
      <Surface className="rounded-md border border-default/50 p-4">
        <Typography.Paragraph size="sm" weight="semibold">
          Surface base
        </Typography.Paragraph>
        <Typography.Paragraph size="xs" color="muted" className="mt-1">
          Contenedor neutral para componer patrones.
        </Typography.Paragraph>
      </Surface>
    ),
  ],
  [
    'Switch',
    () => (
      <Switch defaultSelected>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb>
              <Switch.Icon />
            </Switch.Thumb>
          </Switch.Control>
          <Label>Alertas activas</Label>
        </Switch.Content>
        <Description>Control persistente.</Description>
      </Switch>
    ),
  ],
  [
    'Table',
    () => (
      <Table variant="primary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Tabla de componentes" className="min-w-75">
            <Table.Header>
              <Table.Column id="component" isRowHeader>
                Componente
              </Table.Column>
              <Table.Column id="state">Estado</Table.Column>
            </Table.Header>
            <Table.Body>
              <Table.Row id="button">
                <Table.Cell>Button</Table.Cell>
                <Table.Cell>Base</Table.Cell>
              </Table.Row>
              <Table.Row id="tabs">
                <Table.Cell>Tabs</Table.Cell>
                <Table.Cell>Activo</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    ),
  ],
  [
    'Tabs',
    () => (
      <Tabs defaultSelectedKey="base">
        <Tabs.List aria-label="Estados del catálogo">
          <Tabs.Tab id="base">
            <Tabs.Indicator />
            Base
          </Tabs.Tab>
          <Tabs.Tab id="hover">
            <Tabs.Indicator />
            Hover
          </Tabs.Tab>
          <Tabs.Tab id="focus">
            <Tabs.Indicator />
            Focus
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel id="base">
          <Typography.Paragraph size="sm" color="muted" className="pt-3">
            Vista base del componente.
          </Typography.Paragraph>
        </Tabs.Panel>
        <Tabs.Panel id="hover">
          <Typography.Paragraph size="sm" color="muted" className="pt-3">
            Estado preparado para ajustar.
          </Typography.Paragraph>
        </Tabs.Panel>
        <Tabs.Panel id="focus">
          <Typography.Paragraph size="sm" color="muted" className="pt-3">
            Revisión de foco y accesibilidad.
          </Typography.Paragraph>
        </Tabs.Panel>
      </Tabs>
    ),
  ],
  [
    'Tag',
    () => (
      <TagGroup aria-label="Tag individual">
        <TagGroup.List>
          <Tag id="module">Módulo</Tag>
        </TagGroup.List>
      </TagGroup>
    ),
  ],
  [
    'TagGroup',
    () => (
      <TagGroup aria-label="Tags del módulo">
        <TagGroup.List>
          <Tag id="visual">Visual</Tag>
          <Tag id="base">Base</Tag>
        </TagGroup.List>
      </TagGroup>
    ),
  ],
  [
    'Text',
    () => (
      <div className="grid gap-1 text-center">
        <span className="text-sm font-medium">Texto principal</span>
        <span className="text-xs text-muted">Texto secundario para soporte de lectura.</span>
      </div>
    ),
  ],
  [
    'TextArea',
    () => (
      <TextField>
        <Label>Notas</Label>
        <TextArea placeholder="Ajustar tokens visuales" />
        <Description>Campo multilinea real.</Description>
      </TextField>
    ),
  ],
  [
    'TextField',
    () => (
      <TextField>
        <Label>Título</Label>
        <Input placeholder="Catálogo visual" />
        <Description>Con descripción asociada.</Description>
      </TextField>
    ),
  ],
  [
    'TimeField',
    () => (
      <TimeField defaultValue={catalogTime} fullWidth>
        <Label>Hora</Label>
        <TimeField.Group fullWidth>
          <TimeField.Input>{segment => <TimeField.Segment segment={segment} />}</TimeField.Input>
        </TimeField.Group>
      </TimeField>
    ),
  ],
  [
    'Toast',
    () => (
      <Button
        size="sm"
        variant="outline"
        onPress={() => {
          Toast.toast.info('Notificación real de HeroUI', { description: 'Renderizada por Toast.Provider.' })
        }}
      >
        Mostrar toast
      </Button>
    ),
  ],
  [
    'ToggleButton',
    () => (
      <ToggleButton aria-label="Mostrar grilla" defaultSelected size="sm">
        <AppIcon icon={appIcons.rail.models} size={15} />
      </ToggleButton>
    ),
  ],
  [
    'ToggleButtonGroup',
    () => (
      <ToggleButtonGroup aria-label="Vista" defaultSelectedKeys={['grid']} selectionMode="single" size="sm">
        <ToggleButton aria-label="Cuadrícula" id="grid">
          <AppIcon icon={appIcons.rail.models} size={15} />
        </ToggleButton>
        <ToggleButton aria-label="Lista" id="list">
          <AppIcon icon={appIcons.page.docs} size={15} />
        </ToggleButton>
      </ToggleButtonGroup>
    ),
  ],
  [
    'Toolbar',
    () => (
      <Toolbar aria-label="Herramientas de estilo">
        <Button aria-label="Agregar" isIconOnly size="sm" variant="secondary">
          <AppIcon icon={appIcons.action.add} size={15} />
        </Button>
        <Button aria-label="Ajustes" isIconOnly size="sm" variant="secondary">
          <AppIcon icon={appIcons.action.settings} size={15} />
        </Button>
        <Separator orientation="vertical" />
        <Button size="sm" variant="outline">
          Aplicar
        </Button>
      </Toolbar>
    ),
  ],
  [
    'Tooltip',
    () => (
      <AppTooltip content="Mensaje contextual del componente" delay={150} placement="bottom">
        <Button size="sm" variant="outline">
          Hover
        </Button>
      </AppTooltip>
    ),
  ],
]

const heroUIPreviewMap = new Map(heroUIPreviewEntries)

export const heroUIPreviewCount = heroUIPreviewMap.size

export function HeroUIComponentPreview({ name }: { name: string }) {
  const Preview = heroUIPreviewMap.get(name)

  if (!Preview) {
    return (
      <EmptyState className="text-center">
        Preview pendiente
        {name}
      </EmptyState>
    )
  }

  return <Preview />
}

function CalendarPreview() {
  return (
    <Calendar aria-label="Calendario" defaultValue={catalogDate}>
      <Calendar.Header>
        <Calendar.YearPickerTrigger>
          <Calendar.YearPickerTriggerHeading />
          <Calendar.YearPickerTriggerIndicator />
        </Calendar.YearPickerTrigger>
        <Calendar.NavButton slot="previous" />
        <Calendar.NavButton slot="next" />
      </Calendar.Header>
      <Calendar.Grid>
        <Calendar.GridHeader>{day => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
        <Calendar.GridBody>{date => <Calendar.Cell date={date} />}</Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.YearPickerGrid>
        <Calendar.YearPickerGridBody>{({ year }) => <Calendar.YearPickerCell year={year} />}</Calendar.YearPickerGridBody>
      </Calendar.YearPickerGrid>
    </Calendar>
  )
}

function RangeCalendarPreview() {
  return (
    <RangeCalendar aria-label="Calendario de rango" defaultValue={{ end: catalogEndDate, start: catalogDate }}>
      <RangeCalendar.Header>
        <RangeCalendar.YearPickerTrigger>
          <RangeCalendar.YearPickerTriggerHeading />
          <RangeCalendar.YearPickerTriggerIndicator />
        </RangeCalendar.YearPickerTrigger>
        <RangeCalendar.NavButton slot="previous" />
        <RangeCalendar.NavButton slot="next" />
      </RangeCalendar.Header>
      <RangeCalendar.Grid>
        <RangeCalendar.GridHeader>{day => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
        <RangeCalendar.GridBody>{date => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
      </RangeCalendar.Grid>
      <RangeCalendar.YearPickerGrid>
        <RangeCalendar.YearPickerGridBody>{({ year }) => <RangeCalendar.YearPickerCell year={year} />}</RangeCalendar.YearPickerGridBody>
      </RangeCalendar.YearPickerGrid>
    </RangeCalendar>
  )
}
