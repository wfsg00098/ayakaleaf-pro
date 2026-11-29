import { expect } from 'chai'
import {
  formatUserName,
  isFamilyNameFirst,
} from '@/shared/utils/user-name'

describe('user-name', function () {
  describe('isFamilyNameFirst', function () {
    it('returns true for Chinese locales', function () {
      expect(isFamilyNameFirst('zh-CN')).to.equal(true)
      expect(isFamilyNameFirst('zh-TW')).to.equal(true)
    })

    it('returns false for non-Chinese locales', function () {
      expect(isFamilyNameFirst('en')).to.equal(false)
    })
  })

  describe('formatUserName', function () {
    it('keeps the existing order for English', function () {
      expect(
        formatUserName(
          { first_name: 'Ming', last_name: 'Zhang' },
          'en'
        )
      ).to.equal('Ming Zhang')
    })

    it('joins the family and given names without a space for Chinese', function () {
      expect(
        formatUserName(
          { first_name: 'Ming', last_name: 'Zhang' },
          'zh-CN'
        )
      ).to.equal('ZhangMing')
    })

    it('omits the separator for Chinese-character names', function () {
      expect(
        formatUserName({ first_name: '三', last_name: '张' }, 'zh-CN')
      ).to.equal('张三')
    })

    it('uses the page language for mixed-script names', function () {
      const html = document.documentElement
      const originalLanguage = html.lang
      const user = { first_name: 'Wei', last_name: '王' }
      try {
        html.lang = 'zh-CN'
        expect(formatUserName(user)).to.equal('王Wei')
        html.lang = 'en'
        expect(formatUserName(user)).to.equal('Wei 王')
      } finally {
        html.lang = originalLanguage
      }
    })

    it('supports camelCase API fields', function () {
      expect(
        formatUserName({ firstName: 'Ming', lastName: 'Zhang' }, 'zh-CN')
      ).to.equal('ZhangMing')
    })

    it('trims names and ignores missing parts', function () {
      expect(
        formatUserName({ first_name: ' Ming ', last_name: null }, 'zh-CN')
      ).to.equal('Ming')
    })
  })
})
