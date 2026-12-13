const france = {
  id: "priorities-france-diplomatie", title: "France Diplomatie · Bilateral relations with North Macedonia",
  source: "diplomatie.gouv.fr",
  url: "https://www.diplomatie.gouv.fr/fr/information-par-pays/republique-de-macedoine-du-nord/relations-bilaterales"
};
const greece = {
  id: "priorities-greece-mfa", title: "Greek Ministry of Foreign Affairs · Bilateral statements of 23 July 2025",
  source: "mfa.gr",
  url: "https://www.mfa.gr/en/minister-of-foreign-affairs-george-gerapetritis-statements-following-his-meeting-with-the-minister-of-foreign-affairs-and-foreign-trade-of-north-macedonia-timcho-mucunski-athens-23-07-2025/"
};

module.exports = {
  France: [
    { priority: "eu_integration", text: "France links its support for North Macedonia’s path toward the EU to practical cooperation on the rule of law, good governance and training.", sources: [france] }
  ],
  Greece: [
    { priority: "eu_integration", text: "Greece backs North Macedonia’s European path and emphasizes full implementation of the Prespa Agreement.", sources: [greece] },
    { priority: "investment", text: "The two governments agreed to strengthen investment and economic links, including transport and energy projects that can use the EU Growth Plan for the Western Balkans.", sources: [greece] },
    { priority: "international_support", text: "Greece points to its support for North Macedonia’s NATO accession and wants closer cooperation in the Alliance. Athens also stresses implementation of the bilateral Prespa Agreement.", sources: [greece] }
  ]
};
