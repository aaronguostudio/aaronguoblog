import { defineHandler } from 'nuxt/server'
import { loadContentIndex } from '../../utils/content-index'

export default defineHandler((event) => loadContentIndex(event, 'en'))
