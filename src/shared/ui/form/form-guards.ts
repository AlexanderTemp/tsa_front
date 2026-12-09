export function assertUnsafeProps(componentName: string, props: Record<string, unknown> | undefined, forbiddenKeys: string[]) {
  if (!import.meta.env.DEV || !props) {
    return
  }

  for (const key of forbiddenKeys) {
    if (key in props && props[key] !== undefined) {
      throw new Error(`${componentName} does not allow "${key}". Form values must be controlled only by AppForm/react-hook-form.`)
    }
  }
}
