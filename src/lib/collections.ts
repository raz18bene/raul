import type { Product } from '@/types'

export const sections = {
  filamente: { category: 'filamente-3d', label: 'Filamente 3D' },
  componente: { category: 'componente-electronice', label: 'Componente electronice' },
  accesorii: { category: 'accesorii', label: 'Piese pentru imprimante 3D' },
}
export type Section = keyof typeof sections
type Item = Pick<Product, 'name' | 'attributes'>
export function values(p: Item, key: string): string[] {
  const v = p.attributes?.[key]
  return Array.isArray(v) ? v : typeof v === 'string' ? [v] : []
}

function group(section: Section, slug: string, key: string, value: string, label: string, title: string, description: string) {
  return { section, slug, path: `/${section}/${slug}`, label, title, description,
    includes: (p: Item) => values(p, key).includes(value) }
}

export const collections = [
  group('filamente','pla','Material','PLA','PLA','Filament PLA pentru imprimare 3D',
    'Compară rolele de PLA pentru machete, prototipuri și obiecte decorative. Verifică diametrul, greutatea și dacă produsul include bobina.'),
  group('filamente','petg','Material','PETG','PETG','Filament PETG pentru piese funcționale',
    'Alege PETG pentru carcase și suporturi. Compară culorile și verifică intervalul de temperatură recomandat de producător pentru duză și pat.'),
  group('filamente','tpu','Material','TPU','TPU','Filament flexibil TPU',
    'Pentru protecții și piese flexibile, compară duritatea Shore și verifică dacă extruderul imprimantei poate alimenta filamentul ales.'),
  group('filamente','abs','Material','ABS','ABS','Filament ABS pentru imprimare 3D',
    'Compară variantele ABS pentru piese tehnice. Verifică temperaturile de lucru și cerințele producătorului pentru incintă și ventilație.'),
  group('filamente','bambu-lab','Producator','Bambu Lab','Bambu Lab','Filamente Bambu Lab',
    'Compară materialele și culorile Bambu Lab. Pentru o rezervă Refill ai nevoie de o bobină reutilizabilă compatibilă.'),
  group('componente','placi-de-dezvoltare','Grup produse','PLACI DE DEZVOLTARE','Plăci de dezvoltare','Plăci de dezvoltare și extensii pentru Arduino și ESP32',
    'Alege o placă sau o extensie după microcontroler, conectori și interfețele proiectului. Verifică dacă placa de bază este inclusă.'),
  group('componente','senzori','Grup produse','SENZORI','Senzori','Senzori pentru proiecte electronice',
    'Alege senzorul după mărimea măsurată, domeniul de lucru și precizia necesară. Compară tensiunea de alimentare și tipul de semnal cu placa folosită.'),
  group('componente','motoare','Grup produse','MOTOARE','Motoare','Motoare și module de comandă',
    'Compară tensiunea, curentul și cuplul necesar proiectului. Pentru controlul mișcării, verifică ce driver este potrivit pentru motorul ales.'),
  group('componente','butoane','Grup produse','BUTOANE','Butoane','Butoane și comutatoare electronice',
    'Compară dimensiunile, modul de montare și tipul contactului. Verifică dacă ai nevoie de acționare momentană sau cu reținere.'),
  group('componente','afisaje','Grup produse','AFISARE','Afișaje','Afișaje și module de afișare',
    'Compară dimensiunea și interfața modulelor de afișare. Verifică tensiunea de alimentare și numărul de pini necesari pentru conectare.'),
  group('componente','alimentare','Grup produse','ALIMENTARE','Alimentare','Componente pentru alimentare electrică',
    'Alege componentele de alimentare după tensiune, curent și conector. Verifică dimensiunile și polaritatea înainte de comandă.'),
  group('componente','fire','Grup produse','FIRE','Fire și cabluri','Fire și cabluri pentru electronică',
    'Compară lungimile, tipurile de conector și numărul de fire din fiecare set pentru conexiunile dintre placă, module și breadboard.'),
  group('componente','protectie','Grup produse','PROTECTIE','Protecție','Componente de protecție pentru circuite',
    'Compară valorile nominale și dimensiunile componentelor cu specificațiile circuitului și verifică tipul de montare.'),
  group('componente','sunet','Grup produse','SUNET','Sunet','Microfoane, buzzere și module de sunet',
    'Alege un microfon pentru detectarea sunetului sau un buzzer pentru semnale acustice. Verifică dacă modulul este activ sau pasiv.'),
  group('componente','convertoare','Grup produse','CONVERSIE','Convertoare','Convertoare și regulatoare de tensiune',
    'Compară tensiunea de intrare și ieșire, curentul și posibilitatea de reglaj. Alege un modul step-up pentru ridicarea tensiunii sau step-down pentru reducerea ei.'),
  group('componente','comunicare','Grup produse','COMUNICARE','Comunicare','Module de comunicare și interfețe electronice',
    'Vezi modulele de comunicație și adaptoarele disponibile. Verifică protocolul, interfața fizică și compatibilitatea cu placa de dezvoltare.'),
  // Some kits and matrices have no display group. Keep the match specific to LED, not OLED.
  { section: 'componente' as const, slug: 'leduri', path: '/componente/leduri', label: 'LED-uri',
    title: 'LED-uri, benzi și matrice LED',
    description: 'Compară culorile și diametrele LED-urilor, tipurile de benzi și matricele pentru proiecte de iluminare și semnalizare.',
    includes: (p: Item) => /\bled(?:-?uri)?\b/i.test(p.name) },
  group('accesorii','hotend-uri','Tip','Nozzle','Hotend-uri','Hotend-uri și duze pentru imprimante 3D',
    'Verifică seria imprimantei, diametrul duzei și materialul acesteia. Compară conținutul pachetului pentru hotend și ansamblul complet.'),
  group('accesorii','placi-de-imprimare','Tip','Plate','Plăci de imprimare','Plăci de imprimare 3D',
    'Compară dimensiunile și textura plăcii. Verifică modelul exact al imprimantei și compatibilitatea suprafeței cu filamentul folosit.'),
  group('accesorii','piese-de-schimb','Tip','Spare Parts','Piese de schimb','Piese de schimb pentru imprimante 3D',
    'Verifică seria imprimantei și codul piesei înainte de a alege componentele pentru alimentarea cu filament, extruder sau hotend.'),
]

export function availableCollections(category: string, products: Item[]) {
  return collections.filter(c => sections[c.section].category === category && products.some(c.includes))
}
