// Tiny i18n: a context that gives components t('key') and the current language.
import { createContext, useContext } from 'react'
import km from './km'
import en from './en'

const dictionaries = { km, en }

export const LangContext = createContext({ lang: 'km', t: (k) => k })

export function makeT(lang) {
  return (key) => dictionaries[lang][key] ?? key
}

export function useT() {
  return useContext(LangContext)
}
