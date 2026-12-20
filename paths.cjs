const fs = require('node:fs')
const path = require('node:path')
const parent = path.dirname(__dirname)
const managed = path.basename(__dirname) === 'Source' &&
  ['Development Tools','history.git','Private Docs'].every(name => fs.existsSync(path.join(parent,name)))
const root = managed ? parent : __dirname
const artifacts = path.join(root, managed ? 'Development Tools' : '.', 'artifacts')
module.exports = {managed,store:path.join(artifacts,'store'),releases:path.join(root,managed?'Releases':'artifacts/releases'),dist:path.join(root,'dist'), artifacts, github:path.join(artifacts,'github')}
