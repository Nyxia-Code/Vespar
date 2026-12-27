const fs = require('node:fs')
const path = require('node:path')
const source = path.resolve(__dirname,'..')
const parent = path.dirname(source)
const managed = path.basename(source) === 'Source' &&
  ['Development Tools','history.git','Private Docs'].every(name => fs.existsSync(path.join(parent,name)))
const root = managed ? parent : source
const artifacts = path.join(root, managed ? 'Development Tools' : '.', 'artifacts')
module.exports = {source,managed,store:path.join(artifacts,'store'),releases:path.join(root,managed?'Releases':'artifacts/releases'),dist:path.join(root,'dist'), artifacts, github:path.join(artifacts,'github')}
