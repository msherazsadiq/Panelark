export const NAV: { title: string; groups: { title: string; pages: string[] }[] }[] = [
  { title: 'Get started', groups: [
    { title: 'Start here', pages: ['overview', 'quickstart', 'demo-app'] },
    { title: 'Your own app', pages: ['install', 'client', 'one-screen', 'iphone'] },
    { title: 'Ideas', pages: ['how-it-works', 'glossary'] },
  ] },
  { title: 'Guides', groups: [
    { title: 'Design', pages: ['editor', 'layout', 'navigation', 'flow', 'theme', 'images-icons', 'forms', 'lists-data', 'preview'] },
    { title: 'Publish', pages: ['publish', 'rollback', 'app-versions', 'api-keys'] },
    { title: 'Build', pages: ['connect-api', 'own-components', 'native-functions', 'offline', 'monitoring', 'testing'] },
    { title: 'Your server', pages: ['self-host', 'static-files', 'configuration', 'security', 'backups'] },
  ] },
  { title: 'Reference', groups: [
    { title: 'Format', pages: ['screen-format', 'components', 'actions', 'values', 'styles'] },
    { title: 'Code', pages: ['kotlin-api', 'http-api', 'code-first'] },
  ] },
  { title: 'Help', groups: [
    { title: 'Fix a problem', pages: ['troubleshooting', 'errors'] },
    { title: 'Know more', pages: ['faq', 'app-stores', 'release-notes'] },
  ] },
];
