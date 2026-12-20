import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import {equations} from '../src/equations.js'
import {formulaCount} from '../src/formulas.js'
test('every formula has valid KaTeX',()=>{
 assert.equal(equations.size,formulaCount)
 for(const lines of equations.values())for(const line of lines){
 assert.ok(line&&!line.includes('undefined'))
 assert.match(katex.renderToString(line,{strict:'error'}),/katex-html/)
 }
})
