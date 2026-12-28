// The store of the phone (Google Play Billing, through the Capacitor plugin
// @capgo/native-purchases): the only file that talks to it. Android app only;
// in a browser, and in an iOS build until its own verification exists,
// storeAvailable() is false and nothing here is called.
//
// A purchase made here is NOT acknowledged nor consumed by the plugin: the
// server checks it first (functions/purchases.js), the app takes the coins,
// and only then is it consumed (storeConsume), which is also what lets the
// same pack be bought again. A purchase Google is not told about within three
// days is refunded by Google itself.
import { Capacitor } from '@capacitor/core'
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases'

export const storeAvailable = () => Capacitor.getPlatform() === 'android'

// The products as the store sells them: [{id, price, priceString}], or null
// when the device cannot buy (no Play Store, no account on it).
export async function storeProducts(ids) {
  const { isBillingSupported } = await NativePurchases.isBillingSupported()
  if (!isBillingSupported) return null
  const { products } = await NativePurchases.getProducts({ productIdentifiers: ids, productType: PURCHASE_TYPE.INAPP })
  // (a product given several purchase options in the Play Console comes back
  // once per option: the first is kept, and the purchase lets Play choose, so
  // a pack is meant to have a single price)
  const seen = new Set()
  return (products || []).filter(p => !seen.has(p.identifier) && seen.add(p.identifier))
    .map(p => ({ id: p.identifier, price: p.price, priceString: p.priceString, currency: p.currencyCode }))
}

// Opens the store's sheet for one product. Answers {token} for a paid
// purchase, or what happened instead: {cancelled}, {pending} (a payment that
// is not settled yet, cash for instance), {owned} (an earlier purchase of the
// same pack is still to be settled), {error: code}.
export async function storeBuy(id, accountTag) {
  try {
    const t = await NativePurchases.purchaseProduct({
      productIdentifier: id,
      productType: PURCHASE_TYPE.INAPP,
      isConsumable: false,
      autoAcknowledgePurchases: false,
      appAccountToken: accountTag,
    })
    if (t?.purchaseState === '0') return { pending: true }
    if (t?.purchaseState === '1' && t.purchaseToken) return { token: t.purchaseToken }
    return { error: 'ERROR' }
  } catch (e) {
    const code = e?.code || 'ERROR'
    if (code === 'USER_CANCELED') return { cancelled: true }
    if (code === 'PURCHASE_PENDING') return { pending: true }
    if (code === 'ITEM_ALREADY_OWNED') return { owned: true }
    return { error: String(code) }
  }
}

// The paid purchases the store still holds for this device's account, not
// consumed yet: [{id, token}].
export async function storeOwned() {
  const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP })
  return (purchases || []).filter(p => p.purchaseState === '1' && p.purchaseToken).map(p => ({ id: p.productIdentifier, token: p.purchaseToken }))
}

export async function storeConsume(token) {
  await NativePurchases.consumePurchase({ purchaseToken: token })
}
