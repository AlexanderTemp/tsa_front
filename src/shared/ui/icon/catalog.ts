type IconCatalog = {
  readonly [key: string]: string | IconCatalog
}

type DeepValue<T> = T extends string ? T : T extends Record<string, unknown> ? { [K in keyof T]: DeepValue<T[K]> }[keyof T] : never

export const appIcons = {
  action: {
    activate: 'solar:shield-check-bold-duotone',
    add: 'solar:add-circle-bold-duotone',
    appearance: 'solar:paint-roller-bold-duotone',
    back: 'solar:arrow-left-bold-duotone',
    close: 'solar:close-circle-bold-duotone',
    code: 'solar:code-square-bold-duotone',
    copy: 'solar:copy-bold-duotone',
    deactivate: 'solar:shield-cross-bold-duotone',
    edit: 'solar:pen-new-square-bold-duotone',
    export: 'solar:export-bold-duotone',
    help: 'solar:question-circle-bold-duotone',
    home: 'solar:home-2-bold-duotone',
    import: 'solar:import-bold-duotone',
    logout: 'solar:logout-2-bold-duotone',
    more: 'solar:menu-dots-bold-duotone',
    refresh: 'solar:refresh-bold-duotone',
    remove: 'solar:trash-bin-minimalistic-bold-duotone',
    role: 'solar:shield-user-bold-duotone',
    save: 'solar:diskette-bold-duotone',
    search: 'solar:minimalistic-magnifer-bold-duotone',
    settings: 'solar:settings-bold-duotone',
    tag: 'solar:tag-bold-duotone',
    passwordHidden: 'solar:eye-closed-bold-duotone',
    passwordVisible: 'solar:eye-bold-duotone',
    themeDark: 'solar:moon-stars-bold-duotone',
    themeLight: 'solar:sun-2-bold-duotone',
    themeSystem: 'solar:monitor-bold-duotone',
    unlock: 'solar:lock-keyhole-unlocked-bold-duotone',
    upload: 'solar:upload-bold-duotone',
    view: 'solar:eye-bold-duotone',
  },
  activity: {
    account: 'solar:user-id-bold-duotone',
    accountAdded: 'solar:user-plus-bold-duotone',
    accountRemoved: 'solar:user-cross-bold-duotone',
    cover: 'solar:gallery-wide-bold-duotone',
    documentTemplate: 'solar:documents-bold-duotone',
    event: 'solar:history-bold-duotone',
    locked: 'solar:lock-keyhole-bold-duotone',
    login: 'solar:login-3-bold-duotone',
    loginFailed: 'solar:shield-warning-bold-duotone',
    parameter: 'solar:tuning-square-2-bold-duotone',
    password: 'solar:key-minimalistic-square-2-bold-duotone',
    photo: 'solar:camera-bold-duotone',
    role: 'solar:shield-user-bold-duotone',
    sessions: 'solar:devices-bold-duotone',
    unlocked: 'solar:lock-keyhole-unlocked-bold-duotone',
  },
  inbox: {
    archive: 'solar:archive-bold-duotone',
    empty: 'solar:inbox-unread-bold-duotone',
    inbox: 'solar:inbox-bold-duotone',
    markRead: 'solar:letter-opened-bold-duotone',
    markUnread: 'solar:letter-unread-bold-duotone',
    sent: 'solar:plain-bold-duotone',
    starred: 'solar:star-bold-duotone',
    trash: 'solar:trash-bin-minimalistic-bold-duotone',
  },
  editor: {
    blockquote: 'solar:quote-bold-duotone',
    bold: 'solar:text-bold-bold-duotone',
    bulletList: 'solar:list-bold-duotone',
    code: 'solar:code-bold-duotone',
    codeBlock: 'solar:code-square-bold-duotone',
    horizontalRule: 'solar:minus-bold-duotone',
    image: 'solar:gallery-add-bold-duotone',
    italic: 'solar:text-italic-bold-duotone',
    link: 'solar:link-minimalistic-2-bold-duotone',
    orderedList: 'solar:list-ordered-bold-duotone',
    redo: 'solar:undo-right-bold-duotone',
    strike: 'solar:text-cross-bold-duotone',
    table: 'solar:table-bold-duotone',
    taskList: 'solar:checklist-minimalistic-bold-duotone',
    undo: 'solar:undo-left-bold-duotone',
    unlink: 'solar:link-broken-minimalistic-bold-duotone',
  },
  layout: {
    chevronLeft: 'solar:alt-arrow-left-bold-duotone',
    chevronRight: 'solar:alt-arrow-right-bold-duotone',
    chevronUp: 'solar:alt-arrow-up-bold-duotone',
    chevronUpDown: 'solar:sort-vertical-bold-duotone',
    columns: 'solar:tuning-2-bold-duotone',
    command: 'solar:command-bold-duotone',
    menu: 'solar:hamburger-menu-bold-duotone',
    reorder: 'solar:reorder-bold-duotone',
    sidebarCollapse: 'solar:sidebar-minimalistic-bold-duotone',
  },
  notification: {
    clear: 'solar:broom-bold-duotone',
    empty: 'solar:bell-off-bold-duotone',
    markRead: 'solar:check-read-bold-duotone',
    markUnread: 'solar:letter-unread-bold-duotone',
  },
  object: {
    bell: 'solar:bell-bold-duotone',
    calendar: 'solar:calendar-date-bold-duotone',
    file: 'solar:document-text-bold-duotone',
    user: 'solar:user-rounded-bold-duotone',
  },
  page: {
    dashboard: 'solar:widget-2-bold-duotone',
    docs: 'solar:document-text-bold-duotone',
    login: 'solar:login-2-bold-duotone',
    styleDemo: 'solar:library-bold-duotone',
  },
  rail: {
    alerts: 'solar:bell-bold-duotone',
    dashboard: 'solar:widget-2-bold-duotone',
    map: 'solar:map-point-bold-duotone',
    models: 'solar:layers-minimalistic-bold-duotone',
    samples: 'solar:suitcase-tag-bold-duotone',
    sensors: 'solar:radar-2-bold-duotone',
    settings: 'solar:settings-bold-duotone',
  },
  userMenu: {
    appearance: 'solar:paint-roller-bold-duotone',
    help: 'solar:question-circle-bold-duotone',
    home: 'solar:home-2-bold-duotone',
    logout: 'solar:logout-2-bold-duotone',
    profile: 'solar:user-circle-bold-duotone',
    settings: 'solar:settings-bold-duotone',
  },
  sidebarPage: {
    forms: 'solar:clipboard-list-bold-duotone',
    home: 'solar:home-smile-bold-duotone',
    inbox: 'solar:inbox-bold-duotone',
    serverActions: 'solar:server-square-cloud-bold-duotone',
    featureBuilder: 'solar:folder-with-files-bold-duotone',
    flowMap: 'solar:routing-2-bold-duotone',
    styleDemo: 'solar:library-bold-duotone',
    typography: 'solar:text-square-bold-duotone',
    components: 'solar:widget-6-bold-duotone',
    componentCatalog: 'solar:widget-add-bold-duotone',
    iconCatalog: 'solar:emoji-funny-square-bold-duotone',
    backendContract: 'solar:shield-check-bold-duotone',
  },
  adminPage: {
    audit: 'solar:history-bold-duotone',
    parameters: 'solar:tuning-square-2-bold-duotone',
    permissions: 'solar:key-minimalistic-bold-duotone',
    roles: 'solar:shield-user-bold-duotone',
    users: 'solar:users-group-rounded-bold-duotone',
  },
  settingsPage: {
    account: 'solar:people-nearby-bold-duotone',
    appearance: 'solar:paint-roller-bold-duotone',
    help: 'solar:question-circle-bold-duotone',
    security: 'solar:key-minimalistic-square-2-bold-duotone',
  },
  help: {
    contact: 'solar:letter-bold-duotone',
    docs: 'solar:document-text-bold-duotone',
    keyboard: 'solar:keyboard-bold-duotone',
    version: 'solar:info-square-bold-duotone',
  },
  statusPage: {
    forbidden: 'solar:lock-keyhole-minimalistic-bold-duotone',
    notFound: 'solar:map-point-search-bold-duotone',
  },
  status: {
    danger: 'solar:danger-circle-bold-duotone',
    info: 'solar:info-circle-bold-duotone',
    new: 'solar:star-bold-duotone',
    selected: 'solar:check-bold-duotone',
    success: 'solar:check-circle-bold-duotone',
    warning: 'solar:danger-triangle-bold-duotone',
  },
} as const satisfies IconCatalog

export type AppIconName = DeepValue<typeof appIcons>

function visitIconCatalog(value: string | IconCatalog, entries: Set<string>) {
  if (typeof value === 'string') {
    entries.add(value)
    return
  }

  for (const nestedValue of Object.values(value)) {
    visitIconCatalog(nestedValue, entries)
  }
}

export function collectAppIconNames(catalog: IconCatalog = appIcons) {
  const entries = new Set<string>()
  visitIconCatalog(catalog, entries)
  return [...entries]
}
