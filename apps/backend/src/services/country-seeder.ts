import { prisma } from "./database.js";

interface CountrySeed {
  countryCode: string;
  countryName: string;
  defaultLanguage: string;
  supportedLanguages: string[];
  timezone: string;
  currency: string;
  currencySymbol: string;
  academicYearStart: string;
  academicYearEnd: string;
  termCount: number;
  curricula: Array<{
    name: string;
    code: string;
    authorityType: string;
    description: string;
  }>;
  provinces: Array<{
    code: string;
    officialName: string;
    districts: Array<{
      code: string;
      officialName: string;
    }>;
  }>;
}

const COUNTRIES: CountrySeed[] = [
  {
    countryCode: "ZW",
    countryName: "Zimbabwe",
    defaultLanguage: "en",
    supportedLanguages: ["en", "sn", "nd"],
    timezone: "Africa/Harare",
    currency: "USD",
    currencySymbol: "$",
    academicYearStart: "01-10",
    academicYearEnd: "12-15",
    termCount: 3,
    curricula: [
      { name: "Zimbabwe School Examinations Council", code: "ZIMSEC", authorityType: "EXAMINATION_BOARD", description: "Zimbabwe national curriculum and examinations" },
    ],
    provinces: [
      { code: "ZW-BU", officialName: "Bulawayo", districts: [{ code: "ZW-BU-01", officialName: "Bulawayo Central" }, { code: "ZW-BU-02", officialName: "Bulawayo East" }, { code: "ZW-BU-03", officialName: "Bulawayo West" }] },
      { code: "ZW-HA", officialName: "Harare", districts: [{ code: "ZW-HA-01", officialName: "Harare Central" }, { code: "ZW-HA-02", officialName: "Harare East" }, { code: "ZW-HA-03", officialName: "Harare West" }, { code: "ZW-HA-04", officialName: "Harare South" }] },
      { code: "ZW-MA", officialName: "Manicaland", districts: [{ code: "ZW-MA-01", officialName: "Buhera" }, { code: "ZW-MA-02", officialName: "Chimanimani" }, { code: "ZW-MA-03", officialName: "Chipinge" }, { code: "ZW-MA-04", officialName: "Makoni" }, { code: "ZW-MA-05", officialName: "Mutare" }, { code: "ZW-MA-06", officialName: "Nyanga" }] },
      { code: "ZW-MC", officialName: "Mashonaland Central", districts: [{ code: "ZW-MC-01", officialName: "Bindura" }, { code: "ZW-MC-02", officialName: "Guruve" }, { code: "ZW-MC-03", officialName: "Mazowe" }, { code: "ZW-MC-04", officialName: "Mbire" }, { code: "ZW-MC-05", officialName: "Mount Darwin" }, { code: "ZW-MC-06", officialName: "Rushinga" }, { code: "ZW-MC-07", officialName: "Shamva" }] },
      { code: "ZW-ME", officialName: "Mashonaland East", districts: [{ code: "ZW-ME-01", officialName: "Chikomba" }, { code: "ZW-ME-02", officialName: "Goromonzi" }, { code: "ZW-ME-03", officialName: "Marondera" }, { code: "ZW-ME-04", officialName: "Mudzi" }, { code: "ZW-ME-05", officialName: "Murehwa" }, { code: "ZW-ME-06", officialName: "Mutoko" }, { code: "ZW-ME-07", officialName: "Seke" }, { code: "ZW-ME-08", officialName: "Uzumba-Maramba-Pfungwe" }, { code: "ZW-ME-09", officialName: "Wedza" }] },
      { code: "ZW-MW", officialName: "Mashonaland West", districts: [{ code: "ZW-MW-01", officialName: "Chegutu" }, { code: "ZW-MW-02", officialName: "Hurungwe" }, { code: "ZW-MW-03", officialName: "Kariba" }, { code: "ZW-MW-04", officialName: "Makonde" }, { code: "ZW-MW-05", officialName: "Mhondoro-Ngezi" }, { code: "ZW-MW-06", officialName: "Sanyati" }, { code: "ZW-MW-07", officialName: "Zvimba" }] },
      { code: "ZW-MS", officialName: "Masvingo", districts: [{ code: "ZW-MS-01", officialName: "Bikita" }, { code: "ZW-MS-02", officialName: "Chiredzi" }, { code: "ZW-MS-03", officialName: "Chivi" }, { code: "ZW-MS-04", officialName: "Gutu" }, { code: "ZW-MS-05", officialName: "Masvingo" }, { code: "ZW-MS-06", officialName: "Mwenezi" }, { code: "ZW-MS-07", officialName: "Zaka" }] },
      { code: "ZW-MN", officialName: "Matabeleland North", districts: [{ code: "ZW-MN-01", officialName: "Binga" }, { code: "ZW-MN-02", officialName: "Bubi" }, { code: "ZW-MN-03", officialName: "Hwange" }, { code: "ZW-MN-04", officialName: "Lupane" }, { code: "ZW-MN-05", officialName: "Nkayi" }, { code: "ZW-MN-06", officialName: "Tsholotsho" }, { code: "ZW-MN-07", officialName: "Umguza" }] },
      { code: "ZW-MS", officialName: "Matabeleland South", districts: [{ code: "ZW-MS-01", officialName: "Beitbridge" }, { code: "ZW-MS-02", officialName: "Bulilima" }, { code: "ZW-MS-03", officialName: "Gwanda" }, { code: "ZW-MS-04", officialName: "Insiza" }, { code: "ZW-MS-05", officialName: "Mangwe" }, { code: "ZW-MS-06", officialName: "Matobo" }, { code: "ZW-MS-07", officialName: "Umzingwane" }] },
      { code: "ZW-MI", officialName: "Midlands", districts: [{ code: "ZW-MI-01", officialName: "Chirumhanzu" }, { code: "ZW-MI-02", officialName: "Gokwe North" }, { code: "ZW-MI-03", officialName: "Gokwe South" }, { code: "ZW-MI-04", officialName: "Gweru" }, { code: "ZW-MI-05", officialName: "Kwekwe" }, { code: "ZW-MI-06", officialName: "Mberengwa" }, { code: "ZW-MI-07", officialName: "Shurugwi" }, { code: "ZW-MI-08", officialName: "Zvishavane" }] },
    ],
  },
  {
    countryCode: "ZM",
    countryName: "Zambia",
    defaultLanguage: "en",
    supportedLanguages: ["en", "bem", "ny" ],
    timezone: "Africa/Lusaka",
    currency: "ZMW",
    currencySymbol: "K",
    academicYearStart: "01-15",
    academicYearEnd: "12-10",
    termCount: 3,
    curricula: [
      { name: "Examinations Council of Zambia", code: "ECZ", authorityType: "EXAMINATION_BOARD", description: "Zambian national curriculum and examinations" },
      { name: "Cambridge Assessment International Education", code: "CAMBRIDGE", authorityType: "INTERNATIONAL", description: "Cambridge IGCSE and A-Level" },
    ],
    provinces: [
      { code: "ZM-CE", officialName: "Central", districts: [{ code: "ZM-CE-01", officialName: "Chibombo" }, { code: "ZM-CE-02", officialName: "Kabwe" }, { code: "ZM-CE-03", officialName: "Kapiri Mposhi" }, { code: "ZM-CE-04", officialName: "Mkushi" }, { code: "ZM-CE-05", officialName: "Mumbwa" }, { code: "ZM-CE-06", officialName: "Serenje" }] },
      { code: "ZM-CB", officialName: "Copperbelt", districts: [{ code: "ZM-CB-01", officialName: "Chililabombwe" }, { code: "ZM-CB-02", officialName: "Chingola" }, { code: "ZM-CB-03", officialName: "Kalulushi" }, { code: "ZM-CB-04", officialName: "Kitwe" }, { code: "ZM-CB-05", officialName: "Luanshya" }, { code: "ZM-CB-06", officialName: "Lufwanyama" }, { code: "ZM-CB-07", officialName: "Masaiti" }, { code: "ZM-CB-08", officialName: "Mpongwe" }, { code: "ZM-CB-09", officialName: "Mufulira" }, { code: "ZM-CB-10", officialName: "Ndola" }] },
      { code: "ZM-EA", officialName: "Eastern", districts: [{ code: "ZM-EA-01", officialName: "Chadiza" }, { code: "ZM-EA-02", officialName: "Chipata" }, { code: "ZM-EA-03", officialName: "Katete" }, { code: "ZM-EA-04", officialName: "Lundazi" }, { code: "ZM-EA-05", officialName: "Mambwe" }, { code: "ZM-EA-06", officialName: "Nyimba" }, { code: "ZM-EA-07", officialName: "Petauke" }, { code: "ZM-EA-08", officialName: "Sinda" }, { code: "ZM-EA-09", officialName: "Vubwi" }] },
      { code: "ZM-LP", officialName: "Luapula", districts: [{ code: "ZM-LP-01", officialName: "Chembe" }, { code: "ZM-LP-02", officialName: "Chiengi" }, { code: "ZM-LP-03", officialName: "Kawambwa" }, { code: "ZM-LP-04", officialName: "Mansa" }, { code: "ZM-LP-05", officialName: "Milenge" }, { code: "ZM-LP-06", officialName: "Mwansabombwe" }, { code: "ZM-LP-07", officialName: "Mwense" }, { code: "ZM-LP-08", officialName: "Nchelenge" }, { code: "ZM-LP-09", officialName: "Samfya" }] },
      { code: "ZM-LS", officialName: "Lusaka", districts: [{ code: "ZM-LS-01", officialName: "Chilanga" }, { code: "ZM-LS-02", officialName: "Chongwe" }, { code: "ZM-LS-03", officialName: "Kafue" }, { code: "ZM-LS-04", officialName: "Luangwa" }, { code: "ZM-LS-05", officialName: "Lusaka" }, { code: "ZM-LS-06", officialName: "Rufunsa" }] },
    ],
  },
  {
    countryCode: "ZA",
    countryName: "South Africa",
    defaultLanguage: "en",
    supportedLanguages: ["en", "af", "zu", "xh", "st", "tn", "ts", "ss", "ve", "nr"],
    timezone: "Africa/Johannesburg",
    currency: "ZAR",
    currencySymbol: "R",
    academicYearStart: "01-15",
    academicYearEnd: "12-05",
    termCount: 4,
    curricula: [
      { name: "Department of Basic Education", code: "CAPS", authorityType: "NATIONAL", description: "South African National Curriculum and Assessment Policy Statement" },
      { name: "Independent Examinations Board", code: "IEB", authorityType: "NATIONAL", description: "IEB National Senior Certificate" },
    ],
    provinces: [
      { code: "ZA-EC", officialName: "Eastern Cape", districts: [{ code: "ZA-EC-01", officialName: "Buffalo City" }, { code: "ZA-EC-02", officialName: "Nelson Mandela Bay" }, { code: "ZA-EC-03", officialName: "Sarah Baartman" }, { code: "ZA-EC-04", officialName: "Chris Hani" }, { code: "ZA-EC-05", officialName: "Joe Gqabi" }, { code: "ZA-EC-06", officialName: "OR Tambo" }, { code: "ZA-EC-07", officialName: "Alfred Nzo" }] },
      { code: "ZA-FS", officialName: "Free State", districts: [{ code: "ZA-FS-01", officialName: "Mangaung" }, { code: "ZA-FS-02", officialName: "Lejweleputswa" }, { code: "ZA-FS-03", officialName: "Thabo Mofutsanyana" }, { code: "ZA-FS-04", officialName: "Fezile Dabi" }, { code: "ZA-FS-05", officialName: "Xhariep" }] },
      { code: "ZA-GT", officialName: "Gauteng", districts: [{ code: "ZA-GT-01", officialName: "Johannesburg" }, { code: "ZA-GT-02", officialName: "Tshwane" }, { code: "ZA-GT-03", officialName: "Ekurhuleni" }, { code: "ZA-GT-04", officialName: "Sedibeng" }, { code: "ZA-GT-05", officialName: "West Rand" }] },
    ],
  },
];

export async function seedSupportedCountries(): Promise<void> {
  for (const country of COUNTRIES) {
    const existing = await prisma.countryConfiguration.findUnique({ where: { countryCode: country.countryCode } });
    if (existing) {
      console.log(`  Country ${country.countryCode} already exists, skipping`);
      continue;
    }

    await prisma.countryConfiguration.create({
      data: {
        countryCode: country.countryCode,
        countryName: country.countryName,
        defaultLanguage: country.defaultLanguage,
        supportedLanguages: country.supportedLanguages,
        timezone: country.timezone,
        currency: country.currency,
        currencySymbol: country.currencySymbol,
        academicYearStart: country.academicYearStart,
        academicYearEnd: country.academicYearEnd,
        termCount: country.termCount,
      },
    });
    console.log(`  Created country: ${country.countryName} (${country.countryCode})`);

    for (const curriculum of country.curricula) {
      const uniqueCode = curriculum.code.includes("-") ? curriculum.code : `${curriculum.code}-${country.countryCode}`;
      await prisma.curriculumAuthority.upsert({
        where: { code: uniqueCode },
        update: { countryCode: country.countryCode, authorityType: curriculum.authorityType as any, description: curriculum.description, isActive: true },
        create: {
          countryCode: country.countryCode,
          name: curriculum.name,
          code: uniqueCode,
          authorityType: curriculum.authorityType as any,
          description: curriculum.description,
          isActive: true,
        },
      });
      console.log(`    Curriculum authority: ${curriculum.name} (${uniqueCode})`);
    }

    for (const province of country.provinces) {
      const provinceArea = await prisma.geographicArea.create({
        data: {
          countryCode: country.countryCode,
          type: "PROVINCE",
          code: province.code,
          officialName: province.officialName,
          sortOrder: country.provinces.indexOf(province) + 1,
        },
      });

      for (const district of province.districts) {
        await prisma.geographicArea.create({
          data: {
            countryCode: country.countryCode,
            type: "DISTRICT",
            parentId: provinceArea.id,
            code: district.code,
            officialName: district.officialName,
            sortOrder: province.districts.indexOf(district) + 1,
          },
        });
      }
      console.log(`    Province: ${province.officialName} (${province.districts.length} districts)`);
    }
  }
}

export async function seedDemoTenants(): Promise<void> {
  const demo = [
    { slug: "demo-moe-zw", name: "Ministry of Primary and Secondary Education (Zimbabwe)", type: "GOVERNMENT_MINISTRY", countryCode: "ZW" },
    { slug: "demo-ngo-zw", name: "CAMFED Zimbabwe", type: "NGO", countryCode: "ZW" },
    { slug: "demo-edu-za", name: "Gauteng Department of Education", type: "GOVERNMENT_MINISTRY", countryCode: "ZA" },
    { slug: "demo-edu-zm", name: "Ministry of Education (Zambia)", type: "GOVERNMENT_MINISTRY", countryCode: "ZM" },
  ];

  for (const t of demo) {
    if (await prisma.tenant.findUnique({ where: { organizationSlug: t.slug } })) continue;
    await prisma.tenant.create({
      data: {
        tenantType: t.type as any,
        countryCode: t.countryCode,
        organizationName: t.name,
        organizationSlug: t.slug,
        status: "ACTIVE",
      },
    });
    console.log(`  Created demo tenant: ${t.name}`);
  }
}
