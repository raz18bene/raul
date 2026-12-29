import { collectionRoute } from '@/components/shop/CollectionPage'

export const dynamic = 'force-dynamic'
const route = collectionRoute('accesorii')
export const generateMetadata = route.generateMetadata
export default route.Page
