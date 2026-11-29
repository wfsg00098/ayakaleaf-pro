import { describe, expect, it } from 'vitest'
import {
  formatUserName,
  isFamilyNameFirst,
} from '../../../../app/src/Features/User/UserName.mjs'

describe('UserName', function () {
  describe('isFamilyNameFirst', function () {
    it('recognizes Chinese locales', function () {
      expect(isFamilyNameFirst('zh-CN')).to.equal(true)
      expect(isFamilyNameFirst('zh-TW')).to.equal(true)
      expect(isFamilyNameFirst('en')).to.equal(false)
    })
  })

  describe('formatUserName', function () {
    it('keeps given-name-first order for English', function () {
      expect(
        formatUserName({ first_name: 'Ming', last_name: 'Zhang' }, 'en')
      ).to.equal('Ming Zhang')
    })

    it('uses family-name-first order without a separator for Chinese', function () {
      expect(
        formatUserName({ first_name: 'Ming', last_name: 'Zhang' }, 'zh-CN')
      ).to.equal('ZhangMing')
      expect(
        formatUserName({ first_name: 'Wei', last_name: '王' }, 'zh-CN')
      ).to.equal('王Wei')
    })

    it('omits the separator for Han names', function () {
      expect(
        formatUserName({ first_name: '三', last_name: '张' }, 'zh-CN')
      ).to.equal('张三')
    })

    it('infers family-name-first order for Han names without a locale', function () {
      expect(formatUserName({ first_name: '三', last_name: '张' })).to.equal(
        '张三'
      )
    })

    it('uses given-name-first order for Han names in a non-Chinese locale', function () {
      expect(
        formatUserName({ first_name: '三', last_name: '张' }, 'en')
      ).to.equal('三 张')
    })

    it('supports camelCase fields and missing name parts', function () {
      expect(
        formatUserName({ firstName: ' Ming ', lastName: null }, 'zh-CN')
      ).to.equal('Ming')
    })
  })
})
