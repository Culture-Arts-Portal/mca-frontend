// Photos and ceremonies for the home page. Every photo is from Wikimedia Commons under CC BY-SA 4.0,
// so its photographer and licence MUST stay credited on the page (the slideshow shows them).
import kuombokaLarge from "../../assets/heritage/kuomboka-large.jpg";
import kuombokaSmall from "../../assets/heritage/kuomboka-small.jpg";
import ncwalaLarge from "../../assets/heritage/ncwala-large.jpg";
import ncwalaSmall from "../../assets/heritage/ncwala-small.jpg";
import makishiLarge from "../../assets/heritage/makishi-large.jpg";
import makishiSmall from "../../assets/heritage/makishi-small.jpg";

const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/";

// focus: which part of the photo stays in view when it's cropped (CSS object-position).
export const SLIDES = [
  {
    id: "kuomboka",
    ceremony: "Kuomboka",
    people: "Lozi people",
    province: "Western Province",
    alt: "The royal barge Nalikwanda, with its great elephant, crossing the Barotse floodplain among hundreds of canoes",
    large: kuombokaLarge,
    small: kuombokaSmall,
    focus: "30% 55%",
    photographer: "Chise95",
    source: "https://commons.wikimedia.org/wiki/File:Kumboka_Ceremony_in_Mongu_04.jpg",
  },
  {
    id: "ncwala",
    ceremony: "Ncwala",
    people: "Ngoni people",
    province: "Eastern Province",
    alt: "Ngoni dancers in leopard-skin regalia kicking high in the Ncwala war dance",
    large: ncwalaLarge,
    small: ncwalaSmall,
    focus: "70% 40%",
    photographer: "THE ONE PEOPLE",
    source: "https://commons.wikimedia.org/wiki/File:Ncwala_Ceremony_2026_03.jpg",
  },
  {
    id: "makishi",
    ceremony: "Likumbi lya Mize",
    people: "Luvale people",
    province: "North-Western Province",
    alt: "Makishi masquerade dancers in a red and white mask perform to drummers",
    large: makishiLarge,
    small: makishiSmall,
    focus: "35% 45%",
    photographer: "ChaloNiZambia",
    source: "https://commons.wikimedia.org/wiki/File:Makishi_dancers_in_action_3.jpg",
  },
].map((s) => ({ ...s, license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA }));

// A few of the traditional ceremonies celebrated across the country, by province.
export const CEREMONIES = [
  { name: "Chibwela Kumushi", people: "Lenje", province: "Central" },
  { name: "Ncwala", people: "Ngoni", province: "Eastern" },
  { name: "Kulamba", people: "Chewa", province: "Eastern" },
  { name: "Mutomboko", people: "Lunda", province: "Luapula" },
  { name: "Likumbi lya Mize", people: "Luvale", province: "North-Western" },
  { name: "Ukusefya pa Ng’wena", people: "Bemba", province: "Northern" },
  { name: "Lwiindi Gonde", people: "Tonga", province: "Southern" },
  { name: "Shimunenga", people: "Ila", province: "Southern" },
  { name: "Kuomboka", people: "Lozi", province: "Western" },
  { name: "Kazanga", people: "Nkoya", province: "Western" },
];
