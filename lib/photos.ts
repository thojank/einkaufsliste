export const PHOTO_BUCKET = "fotos";

const FILE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;

/** Nur Pfade der Form <Haushalt>/<Kennung>.jpg, alles andere ist kein Foto der App. */
export const isPhotoPath = (path: string) => FILE.test(path);
export const photoPath = (household: string) => `${household}/${crypto.randomUUID()}.jpg`;
export const photoUrl = (path: string) => `/foto/${path}`;
