import antfu from '@antfu/eslint-config'

export default antfu({
  formatters: true,
  vue: true,
  // Managed verbatim by YunYouJun/yun's asset sync script.
  ignores: ['apps/journey/scripts/xiaoyun/**'],
  rules: {
    'antfu/reasonable-newline': 'off',
    'style/list-style': 'off',
  },
})
