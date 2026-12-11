export const components = ['button', 'tabs', 'dialog'];
export const ports = ['react', 'angular', 'vue', 'elements'];
export const selectedExport = {
  react: { button: 'Button', tabs: 'TabsRoot', dialog: 'DialogRoot' },
  angular: { button: 'VfButtonDirective', tabs: 'VfTabsRootDirective', dialog: 'VfDialogRootDirective' },
  vue: { button: 'Button', tabs: 'TabsRoot', dialog: 'DialogRoot' },
  elements: { tabs: 'VfTabsElement' },
};
export const externals = {
  react: ['react', 'react/*'],
  angular: ['@angular/*', 'rxjs', 'rxjs/*'],
  vue: ['vue', 'vue/*'],
  elements: [],
};
