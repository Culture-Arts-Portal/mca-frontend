// Photos and ceremonies for the home page. Every photo is from Wikimedia Commons under CC BY-SA 4.0,
// so its photographer and licence MUST stay credited on the page (the slideshow shows them).
import kuombokaLarge from "../../assets/heritage/kuomboka-large.jpg";
import kuombokaSmall from "../../assets/heritage/kuomboka-small.jpg";
import ncwalaLarge from "../../assets/heritage/ncwala-large.jpg";
import ncwalaSmall from "../../assets/heritage/ncwala-small.jpg";
import makishiLarge from "../../assets/heritage/makishi-large.jpg";
import makishiSmall from "../../assets/heritage/makishi-small.jpg";
import drummers from "../../assets/arts/drummers.jpg";
import drum from "../../assets/arts/drum.jpg";
import stoneBowls from "../../assets/arts/plates.jpg";
import carvings from "../../assets/arts/gourds.jpg";
import woodPlate from "../../assets/arts/woodplate.jpg";
import wireBike from "../../assets/arts/wirebike.jpg";
import baskets from "../../assets/arts/baskets.jpg";
import claypots from "../../assets/arts/pots.jpg";
import carver from "../../assets/arts/carver.jpg";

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

// ---------- The home page collage ----------
// Each tile shows one art form and moves through its own photos. All from Wikimedia Commons
// (CC BY-SA), credited under the collage.

const CC_BY_SA_3 = "https://creativecommons.org/licenses/by-sa/3.0/";
const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const TILES = [
  {
    id: "ceremony",
    short: "Ceremony", // label on small screens
    art: "Ceremony and dance",
    photos: SLIDES.map((s) => ({
      src: s.small, srcLarge: s.large, focus: s.focus, alt: s.alt,
      caption: `${s.ceremony} · ${s.people}, ${s.province}`,
      photographer: s.photographer, source: s.source, license: s.license, licenseUrl: s.licenseUrl,
    })),
  },
  {
    id: "music",
    short: "Music", // label on small screens
    art: "Music",
    photos: [
      {
        src: drummers, focus: "40% 50%", caption: "Drummers at a traditional ceremony",
        alt: "Drummers play for dancers at an outdoor ceremony",
        photographer: "Chipotle84", source: commons("Chipochipyelaculturalevents_20240312_122836_208.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
      {
        src: drum, focus: "50% 40%", caption: "A hand-carved, painted drum",
        alt: "A large wooden drum with a cowhide top and a carved, painted face",
        photographer: "Tsinkala", source: commons("African_Traditional_Drum_on_Sale.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
    ],
  },
  {
    id: "crafts",
    short: "Crafts", // label on small screens
    art: "Crafts",
    photos: [
      {
        src: stoneBowls, focus: "50% 60%", caption: "Carved and painted stone bowls",
        alt: "Rows of carved stone bowls painted with animals, laid out for sale",
        photographer: "Tsinkala", source: commons("Beautiful_stone_plates.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
      {
        src: carvings, focus: "50% 55%", caption: "Carved wooden figures and bowls",
        alt: "Brightly painted carved figures and bowls on a market table",
        photographer: "Tsinkala", source: commons("Beautiful_artworks.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
      {
        src: baskets, focus: "50% 50%", caption: "Woven baskets and straw hats",
        alt: "Woven baskets and straw hats stacked at a roadside stall",
        photographer: "Hans Hillewaert", source: commons("Straw_hats_and_baskets.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
      {
        src: claypots, focus: "50% 65%", caption: "Clay pots by the Zambezi",
        alt: "Rows of hand-made clay pots on the sand beside the Zambezi river",
        photographer: "Kisho images", source: commons("Clay_Gourds,_Zambezi_Zambia.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
      {
        src: carver, focus: "50% 55%", caption: "A carver shaping a wooden plate",
        alt: "A craftsman seated outside a market stall, carving a wooden plate",
        photographer: "Tsinkala", source: commons("Crafting_a_plate.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
    ],
  },
  {
    id: "visual",
    short: "Art", // label on small screens
    art: "Painting and sculpture",
    photos: [
      {
        src: woodPlate, focus: "50% 55%", caption: "A painted wooden plate",
        alt: "A wooden plate painted with a rhino under an acacia tree",
        photographer: "Tsinkala", source: commons("Big_Wooden_Plate_with_Animal_Artwork.jpg"),
        license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA,
      },
      {
        src: wireBike, focus: "45% 60%", caption: "A wire sculpture from Kitwe",
        alt: "A motorbike sculpture made from recycled wire and tyre rubber",
        photographer: "Hans Hillewaert", source: commons("Wire_Bike_in_Zambia.jpg"),
        license: "CC BY-SA 3.0", licenseUrl: CC_BY_SA_3,
      },
    ],
  },
];
