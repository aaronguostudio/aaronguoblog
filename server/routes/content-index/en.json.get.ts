import { loadContentIndex } from '../../utils/content-index'

export default defineEventHandler((event) => loadContentIndex(event, 'en'))
