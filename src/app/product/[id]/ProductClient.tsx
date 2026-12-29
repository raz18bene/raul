'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Card } from '@/lib/related'
import { Product } from '@/types'
import { useCart } from '@/hooks/useCart'
import Link from 'next/link'

export default function ProductClient({ product, recommended }: { product: Product; recommended: Card[] }) {
  const router = useRouter()
  const { addToCart } = useCart()
  const [qty, setQty] = useState(1)
  const [mainImg, setMainImg] = useState(product.images?.[0] || '')
  const [added, setAdded] = useState(false)

  const price = parseFloat(String(product.sale_price ?? product.price ?? 0)) || 0
  const inStock = product.stock > 0
  const lowStock = product.stock > 0 && product.stock <= 10

  function handleAdd() {
    addToCart({ id: product.id, name: product.name, price, images: product.images || [], stock: product.stock, sku: product.sku }, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <>
      <button onClick={() => router.back()} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: '0.9rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        ← Înapoi
      </button>

      <div className="product-page-layout">
        <div className="product-gallery">
          {mainImg ? (
            <img className="main-product-img" src={mainImg} alt={product.name} />
          ) : (
            <div className="main-product-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5rem', opacity: 0.3 }}>📦</div>
          )}
          {product.images && product.images.length > 1 && (
            <div className="thumb-row">
              {product.images.map((src, i) => (
                <img key={i} src={src} className={`thumb ${mainImg === src ? 'active' : ''}`} alt="" onClick={() => setMainImg(src)} />
              ))}
            </div>
          )}

          {product.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1rem', borderLeft: '3px solid var(--primary)', paddingLeft: '0.75rem' }}>Descriere</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{product.description}</p>
            </div>
          )}

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1rem', borderLeft: '3px solid var(--primary)', paddingLeft: '0.75rem' }}>Specificații</h3>
              <table className="specs-table">
                <tbody>
                  {Object.entries(product.attributes).map(([k, v]) => (
                    <tr key={k}><td>{k}</td><td>{Array.isArray(v) ? v.join(', ') : v}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <p style={{ color: 'var(--primary)', fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem', opacity: 0.8 }}>
            {(product.categories as any)?.name}
          </p>
          <h1 className="product-detail-name">{product.name}</h1>
          {product.sku && <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '1.25rem' }}>SKU: {product.sku}</p>}

          <div style={{ marginBottom: '1.25rem' }}>
            <span className="product-detail-price" style={{ display: "block", textAlign: "center" }}>{price.toFixed(2)} RON</span>
            {product.sale_price && (
              <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', fontSize: '1.1rem', marginLeft: '0.75rem' }}>{parseFloat(String(product.price ?? 0)).toFixed(2)} RON</span>
            )}
          </div>

          <span className={`stock-badge ${!inStock ? 'stock-out' : lowStock ? 'stock-low' : 'stock-ok'}`} style={{ marginBottom: '1.5rem', display: 'inline-block' }}>
            {!inStock ? 'Stoc Epuizat' : lowStock ? `Stoc Limitat: ${product.stock} buc` : `În Stoc: ${product.stock} buc`}
          </span>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <div className="qty-control">
              <button className="qty-btn" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
              <span className="qty-display">{qty}</span>
              <button className="qty-btn" onClick={() => setQty(q => Math.min(product.stock, q + 1))}>+</button>
            </div>
            <button
              className="btn btn-primary"
              onClick={handleAdd}
              disabled={!inStock}
              style={{ flex: 1, justifyContent: 'center', minWidth: 180, background: added ? 'var(--success)' : undefined }}
            >
              {added ? '✓ Adăugat în Coș!' : '🛒 Adaugă în Coș'}
            </button>
          </div>
        </div>
      </div>

      {recommended.length > 0 && (
        <section style={{ marginTop: '4rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--primary)', marginBottom: '1.25rem', borderLeft: '3px solid var(--primary)', paddingLeft: '0.75rem' }}>
            Produse recomandate
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
            {recommended.map(p => {
              const rPrice = p.sale_price ?? p.price
              return (
                <Link prefetch={false} key={p.id} href={`/product/${p.id}`} style={{ textDecoration: 'none', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', display: 'block', transition: 'transform 0.2s, border-color 0.2s' }}
                  onMouseOver={e => { (e.currentTarget as any).style.transform = 'translateY(-3px)'; (e.currentTarget as any).style.borderColor = 'var(--primary)' }}
                  onMouseOut={e => { (e.currentTarget as any).style.transform = ''; (e.currentTarget as any).style.borderColor = 'var(--border)' }}>
                  {p.images?.[0] && <img loading="lazy" src={p.images[0]} alt={p.name} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover' }} />}
                  <div style={{ padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{p.name}</div>
                    <div style={{ color: 'var(--primary)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{parseFloat(String(rPrice ?? 0)).toFixed(2)} RON{p.stock <= 0 && <small> · Fără stoc</small>}</div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
