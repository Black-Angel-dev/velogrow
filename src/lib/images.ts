/**
 * One place for every photo on the site. Swap any ID here and it changes everywhere.
 * All are free-licence Unsplash photos (https://unsplash.com/license) — no attribution required.
 */
export const unsplash = (id: string, w = 1400, q = 72) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;

export const PHOTO = {
  cornGolden: '1530464684439-723262c0d16e',   // corn fields at golden hour
  wheatSunset: '1596415340783-e459d0757527',  // green wheat field at sunset
  fieldSky: '1649665612550-df97d3cc7de1',    // wide green field, open sky
  cornSelective: '1551810080-3eb3be72d3f4',   // corn field, shallow focus
  combines: '1635174815612-fd9636f70146',     // two combines in a wheat field
  truck: '1600747476236-76579658b1b1',        // truck on a harvested field
  tractor: '1632064535948-d387f1c8789c',      // tractor + trailer
  harvester: '1565647952915-9644fcd446a4',    // harvesting machine
  wheatHands: '1515276427842-f85802d514a2',   // hands holding wheat
  veggieBasket: '1627989147125-a004d05946d3', // vegetables in a woven basket
  tomatoes: '1629398781739-9caec1eb9409',     // tomatoes in a basket
  boxHandover: '1605000797499-95a51c5269ae',  // person carrying a box (logistics)
} as const;

/** Hero background reel — index matches the three hero cards (contract · escrow · delivery). */
export const HERO_REEL = [PHOTO.cornGolden, PHOTO.combines, PHOTO.truck].map((id) => unsplash(id, 2000, 70));
export const AUTH_REEL = [PHOTO.wheatSunset, PHOTO.cornGolden, PHOTO.fieldSky].map((id) => unsplash(id, 1800, 65));
