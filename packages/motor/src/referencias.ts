import type { Referencia } from "@skincare/contrato";

/**
 * Referencias usadas por las reglas. Todas comprobadas en PubMed (PMID y DOI)
 * el 2026-12-21 o el 2026-12-27. No añadir ninguna sin verificarla antes.
 */
export const REF = {
  hughes2013: {
    cita: "Hughes MC et al. Sunscreen and prevention of skin aging: a randomized trial. Ann Intern Med. 2013;158(11):781-90.",
    pmid: "23732711",
    doi: "10.7326/0003-4819-158-11-201306040-00002",
  },
  draelos2018: {
    cita: "Draelos ZD. The science behind skin care: Cleansers. J Cosmet Dermatol. 2018;17(1):8-14.",
    pmid: "29231284",
    doi: "10.1111/jocd.12469",
  },
  purnamawati2017: {
    cita: "Purnamawati S et al. The Role of Moisturizers in Addressing Various Kinds of Dermatitis: A Review. Clin Med Res. 2017;15(3-4):75-87.",
    pmid: "29229630",
    doi: "10.3121/cmr.2017.1363",
  },
  johansen2003: {
    cita: "Johansen JD. Fragrance contact allergy: a clinical review. Am J Clin Dermatol. 2003;4(11):789-98.",
    pmid: "14572300",
    doi: "10.2165/00128071-200304110-00006",
  },
  reynolds2024: {
    cita: "Reynolds RV et al. Guidelines of care for the management of acne vulgaris. J Am Acad Dermatol. 2024;90(5):1006.e1-1006.e30.",
    pmid: "38300170",
    doi: "10.1016/j.jaad.2023.12.017",
  },
  liu2020: {
    cita: "Liu H et al. Topical azelaic acid, salicylic acid, nicotinamide, sulphur, zinc and fruit acid (alpha-hydroxy acid) for acne. Cochrane Database Syst Rev. 2020;5:CD011368.",
    pmid: "32356369",
    doi: "10.1002/14651858.CD011368.pub2",
  },
  king2023: {
    cita: "King S et al. A systematic review to evaluate the efficacy of azelaic acid in the management of acne, rosacea, melasma and skin aging. J Cosmet Dermatol. 2023;22(10):2650-2662.",
    pmid: "37550898",
    doi: "10.1111/jocd.15923",
  },
  kafi2007: {
    cita: "Kafi R et al. Improvement of naturally aged skin with vitamin A (retinol). Arch Dermatol. 2007;143(5):606-12.",
    pmid: "17515510",
    doi: "10.1001/archderm.143.5.606",
  },
  alNiaimi2017: {
    cita: "Al-Niaimi F, Chiang NYZ. Topical Vitamin C and the Skin: Mechanisms of Action and Clinical Applications. J Clin Aesthet Dermatol. 2017;10(7):14-17.",
    pmid: "29104718",
    doi: null,
  },
  hakozaki2002: {
    cita: "Hakozaki T et al. The effect of niacinamide on reducing cutaneous pigmentation and suppression of melanosome transfer. Br J Dermatol. 2002;147(1):20-31.",
    pmid: "12100180",
    doi: "10.1046/j.1365-2133.2002.04834.x",
  },
  castanedo2014: {
    cita: "Castanedo-Cazares JP et al. Near-visible light and UV photoprotection in the treatment of melasma: a double-blind randomized trial. Photodermatol Photoimmunol Photomed. 2014;30(1):35-42.",
    pmid: "24313385",
    doi: "10.1111/phpp.12086",
  },
  schaller2020: {
    cita: "Schaller M et al. Recommendations for rosacea diagnosis, classification and management: update from the global ROSacea COnsensus 2019 panel. Br J Dermatol. 2020;182(5):1269-1276.",
    pmid: "31392722",
    doi: "10.1111/bjd.18420",
  },
  arif2015: {
    cita: "Arif T. Salicylic acid as a peeling agent: a comprehensive review. Clin Cosmet Investig Dermatol. 2015;8:455-61.",
    pmid: "26347269",
    doi: "10.2147/CCID.S84765",
  },
  tang2018: {
    cita: "Tang SC, Yang JH. Dual Effects of Alpha-Hydroxy Acids on the Skin. Molecules. 2018;23(4):863.",
    pmid: "29642579",
    doi: "10.3390/molecules23040863",
  },
  bozzo2011: {
    cita: "Bozzo P et al. Safety of skin care products during pregnancy. Can Fam Physician. 2011;57(6):665-7.",
    pmid: "21673209",
    doi: null,
  },
  desmaquillanteAceite2017: {
    cita: "Parnsamut N et al. Development and efficacy assessments of tea seed oil makeup remover. Ann Pharm Fr. 2017.",
    pmid: "27988044",
    doi: "10.1016/j.pharma.2016.11.001",
  },
  limpiadorGrasa2014: {
    cita: "Yokoi A et al. A cleanser based on sodium laureth carboxylate and alkyl carboxylates washes facial sebum well but does not induce dry skin. J Cosmet Dermatol. 2014.",
    pmid: "25399616",
    doi: "10.1111/jocd.12118",
  },
  hidratanteGrasa2023: {
    cita: "Detudom P et al. Efficacy of anti-sebum moisturizing cream containing 2% l-carnitine and 5% epigallocatechin gallate in seborrhea: A randomized clinical trial. J Cosmet Dermatol. 2023.",
    pmid: "37194909",
    doi: "10.1111/jocd.15816",
  },
  retinoideGlicolico1999: {
    cita: "Appa Y. Retinoid therapy: compatible skin care. Skin Pharmacol Appl Skin Physiol. 1999.",
    pmid: "10393518",
    doi: "10.1159/000029864",
  },
  pautasAdapaleno2018: {
    cita: "Tan J et al. The safety and efficacy of four different fixed combination regimens of adapalene 0.1%/benzoyl peroxide 2.5% gel for the treatment of acne vulgaris: results from a randomised controlled study. Eur J Dermatol. 2018.",
    pmid: "30187864",
    doi: "10.1684/ejd.2018.3367",
  },
  hidratanteAdapaleno2013: {
    cita: "Matsunaga K et al. Adjunctive usage of a non-comedogenic moisturizer with adapalene gel 0.1% improves local tolerance: a randomized, investigator-blinded, split-face study in healthy Asian subjects. J Dermatolog Treat. 2013.",
    pmid: "22384983",
    doi: "10.3109/09546634.2012.661037",
  },
} as const satisfies Record<string, Referencia>;
