import { expect } from 'chai'
import {
  parseBibtex,
  serializeEntry,
  replaceEntryInSource,
} from '../../frontend/js/bibtex/bibtex-parser'
import { summarizeAuthors } from '../../frontend/js/bibtex/author-names'

const sample = `
@string{ acmpub = {ACM Press} }

@article{doe2020,
  author  = {Doe, Jane and Smith, John},
  title   = {A Study of {BibTeX} Parsing},
  journal = {Journal of Tests},
  year    = 2020,
}

@book{knuth1984,
  author    = "Donald E. Knuth",
  title     = {The {\\TeX}book},
  publisher = acmpub # { International},
  date      = {1984-01-15},
}

@misc{dup2020, title={First} }
@misc{dup2020, title={Second} }
`

describe('BibTeX parser', function () {
  it('parses entries and macros and flags duplicate citation keys', function () {
    const result = parseBibtex(sample)
    expect(result.entries).to.have.lengthOf(4)
    expect(result.macros.get('acmpub')).to.equal('ACM Press')
    expect(result.duplicateKeys.has('dup2020')).to.equal(true)

    const [article, book] = result.entries
    expect(article.type).to.equal('article')
    expect(article.key).to.equal('doe2020')
    expect(article.getTitle()).to.equal('A Study of BibTeX Parsing')
    expect(article.getYear()).to.equal('2020')
    expect(article.getAuthors()).to.deep.equal(['Jane Doe', 'John Smith'])
    expect(book.getAuthors()).to.deep.equal(['Donald E. Knuth'])
    expect(book.getField('publisher').display).to.equal('ACM Press International')
    expect(book.getYear()).to.equal('1984')
  })

  it('summarizes author lists', function () {
    expect(summarizeAuthors('Doe, Jane and Smith, John')).to.equal('Doe & Smith')
    expect(summarizeAuthors('A, X and B, Y and C, Z')).to.equal('A et al.')
    expect(summarizeAuthors('Doe, Jane and others')).to.equal('Doe et al.')
  })

  it('writes an edited entry back to its source range', function () {
    const original = parseBibtex(sample).entries[0]
    const edited = original.setField('year', '2021').setKey('doe2021')
    const serialized = serializeEntry(edited)
    expect(serialized).to.include('@article{doe2021,')
    expect(serialized).to.include('{2021}')

    const source = replaceEntryInSource(sample, original, serialized)
    const reparsed = parseBibtex(source)
    expect(reparsed.entries).to.have.lengthOf(4)
    expect(reparsed.entries[0].key).to.equal('doe2021')
    expect(reparsed.entries[0].getYear()).to.equal('2021')
    expect(reparsed.entries[0].getTitle()).to.equal(original.getTitle())
  })
})
