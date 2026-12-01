import { Permitteringsskjema } from './Permitteringsskjema';

const gyldigSkjema = {
    type: 'PERMITTERING_UTEN_LØNN',
    bedriftNr: '999999999',
    bedriftNavn: 'Bedrift AS',
    kontaktNavn: 'Kari',
    kontaktEpost: 'kari@example.com',
    kontaktTlf: '12345678',
    antallBerørt: '3',
    årsakskode: 'BRANN',
    yrkeskategorier: [{ konseptId: 1, styrk08: '1234', label: 'Snekker' }],
    startDato: '2026-01-01',
    sluttDato: '2026-02-01',
};

const feilmeldinger = (input: unknown) => {
    const result = Permitteringsskjema.safeParse(input);
    return result.success
        ? {}
        : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
};

describe('Permitteringsskjema', () => {
    it('godtar et gyldig skjema og konverterer antall og datoer', () => {
        const result = Permitteringsskjema.safeParse(gyldigSkjema);
        expect(result.success).toBe(true);
        expect(result.data?.antallBerørt).toBe(3);
        expect(result.data?.startDato).toEqual(new Date('2026-01-01'));
        expect(result.data?.ukjentSluttDato).toBe(false);
    });

    it('gir norske meldinger for felter som mangler', () => {
        expect(feilmeldinger({ type: 'MASSEOPPSIGELSE' })).toMatchObject({
            kontaktNavn: 'Navn på kontakperson må fylles ut',
            kontaktEpost: 'E-post til kontakperson må fylles ut',
            kontaktTlf: 'Telefonnummer til kontakperson må fylles ut',
            antallBerørt: 'Antall berørte må være et heltall',
            årsakskode: 'Årsak må fylles ut',
            startDato: 'Startdato må fylles ut',
        });
    });

    it.each([
        ['kontaktEpost', 'ikke-epost', 'E-post til kontaktperson er ikke gyldig'],
        ['antallBerørt', 'abc', 'Antall berørte må være et heltall'],
        ['antallBerørt', '1.5', 'Antall berørte må være et heltall'],
        ['antallBerørt', '0', 'Antall berørte må være minst 1'],
        ['yrkeskategorier', [], 'Du må velge minst én yrkeskategori'],
        ['sluttDato', '2025-01-01', 'Sluttdato må være etter startdato'],
        [
            'sluttDato',
            undefined,
            'Du må oppgi en sluttdato eller huke av for at sluttdato er ukjent',
        ],
    ])('gir melding for ugyldig %s (%p)', (felt, verdi, melding) => {
        expect(feilmeldinger({ ...gyldigSkjema, [felt]: verdi })).toEqual({ [felt]: melding });
    });

    it('krever ikke sluttdato når den er ukjent', () => {
        expect(
            feilmeldinger({ ...gyldigSkjema, sluttDato: undefined, ukjentSluttDato: true })
        ).toEqual({});
    });

    it('gir bare startdato-feil når startdato mangler', () => {
        expect(feilmeldinger({ ...gyldigSkjema, startDato: undefined })).toEqual({
            startDato: 'Startdato må fylles ut',
        });
    });
});
