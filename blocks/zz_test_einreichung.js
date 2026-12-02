module.exports = {
  name: 'Test-Einreichung',
  description: 'Testblock für den Einreichungs-Workflow.',
  category: 'Test',
  inputs: [{ id: 'action', name: 'Action', types: ['action'] }],
  options: [],
  outputs: [{ id: 'action', name: 'Action', types: ['action'] }],
  code(cache) {
    this.RunNextBlock('action', cache)
  },
}
