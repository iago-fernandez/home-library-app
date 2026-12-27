import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_IMPORTED_SUBJECTS, normalizeSubjects } from '#lib/utils/subjectTaxonomy';

describe('normalizeSubjects', () => {
    it('maps standard genres canonically in Spanish and English', () => {
        assert.deepEqual(normalizeSubjects(['***terror***'], 'es'), ['Terror']);
        assert.deepEqual(normalizeSubjects(['***terror***'], 'en'), ['Horror']);
        assert.deepEqual(normalizeSubjects(['Drama'], 'es'), ['Teatro']);
        assert.deepEqual(normalizeSubjects(['Familie'], 'es'), ['Familia']);
        assert.deepEqual(normalizeSubjects(['Spanish: Fantasy'], 'es'), ['Fantasía']);
    });

    it('splits compound subjects while preserving direct canonical entries', () => {
        assert.deepEqual(normalizeSubjects(['Fantasy & Magic'], 'es'), ['Fantasía', 'Magia']);
        assert.deepEqual(normalizeSubjects(['Jeugdboeken ; verhalen'], 'es'), ['Ficción infantil']);
        assert.deepEqual(normalizeSubjects(['Science fiction, fantasy, horror'], 'es'), [
            'Ciencia ficción',
            'Fantasía',
            'Terror'
        ]);
        assert.deepEqual(normalizeSubjects(['Comics & Graphic Novels'], 'es'), ['Cómics y novela gráfica']);
        assert.deepEqual(normalizeSubjects(['Body, Mind & Spirit'], 'es'), ['Espiritualidad']);
        assert.deepEqual(normalizeSubjects(['World War, 1939-1945'], 'es'), ['Segunda Guerra Mundial']);
        assert.deepEqual(normalizeSubjects(['World War, 1914-1918'], 'en'), ['World War I']);
    });

    it('deduplicates variants and ranks by frequency', () => {
        assert.deepEqual(normalizeSubjects(['Relatos de aventura', 'Relatos de aventuras'], 'es'), ['Aventura']);
        assert.deepEqual(
            normalizeSubjects(
                ['Fiction', 'Asesinato', 'Relatos de aventuras', 'Psychological', 'Classics', 'Novela', 'Relatos de aventura'],
                'es'
            ),
            ['Aventura', 'Ficción psicológica', 'Literatura clásica']
        );
        assert.deepEqual(
            normalizeSubjects(
                ['Fiction', 'Magic Realism', 'Roman colombien', 'Littérature épique', 'Epic poems', 'Colombian fiction', 'Classics'],
                'es'
            ),
            ['Literatura colombiana', 'Poesía', 'Realismo mágico', 'Literatura clásica']
        );
        assert.deepEqual(
            normalizeSubjects(
                ['Science fiction', 'Space opera', 'Sci-fi', 'Ecology', 'Politics', 'Adventure', 'Fiction'],
                'en'
            ),
            ['Science fiction', 'Space opera', 'Environment', 'Politics', 'Adventure']
        );
    });

    it('uses broad fallback categories only when no specific subjects match', () => {
        assert.deepEqual(normalizeSubjects(['Fiction', 'Hospitales psiquiatricos', 'Novela'], 'es'), [
            'Ficción',
            'Novelas'
        ]);
        assert.deepEqual(normalizeSubjects(['Fiction', 'Fantasy', 'Novela'], 'es'), ['Fantasía']);
    });

    it('cleans noisy multilingual real-world catalog payloads', () => {
        const narniaLion = [
            'Juvenile Nonfiction', 'the Blitz', 'fauns', 'Turkish Delight', 'lions',
            "English Children's stories", 'Fantasy & Magic', 'Action & Adventure', 'Classics',
            'English Fantasy fiction', 'Witches', 'Winter', 'Science Fiction & Fantasy',
            'English Christian fiction', 'Spanish language materials', 'Fiction', 'Good and evil',
            'Leones', 'Magic', 'Translations from English', "Children's stories, English",
            'Young Adult Fiction', 'Novela fantástica', 'open_syllabus_project', 'Fantasy fiction',
            'Juvenile Fiction', 'Bien y mal', 'Fantasy', 'Fairy Tales', 'Lion',
            'Narnia (Imaginary place)', 'Children', 'Animals', 'Aslan the Lion (Fictitious character)',
            'Friendship', 'Narnia (Lugar imaginario)', 'Narnia (imaginary place), fiction',
            "Children's Fiction", 'Large type books', "Children's literature, study and teaching",
            'British and irish fiction (fictional works by one author)',
            'Adventure and adventurers, fiction', 'Child and youth fiction', 'Lion, fiction',
            'Witches, fiction', 'Short Stories', 'Literature and fiction, fantasy',
            'Fiction, fantasy, general', 'Fiction, action & adventure', 'Pictorial works',
            'Fiction, thrillers, general', 'Accelerated Reader', '5.8', 'History', 'Histoire',
            'Christianity', 'Juvenile works', 'Siblings', 'Voyages and travels', 'Fantasmes',
            "Children's Books", 'All Ages'
        ];

        assert.deepEqual(normalizeSubjects(narniaLion, 'es'), [
            'Fantasía',
            'Ficción infantil',
            'Aventura',
            'Ficción juvenil',
            'No ficción juvenil',
            'Magia'
        ]);

        const amulet = [
            'Education', 'Haunted House', 'Supernatural', 'Amulet', 'Robots', 'Elves',
            'Adventure', 'Mystery', 'Fiction', 'Amulets', 'Haunted houses',
            'Comic books, strips, etc', 'Comic books, strips', 'Brothers and sisters, fiction',
            'Adventure and adventurers, fiction', 'Monsters, fiction', 'Robots, fiction',
            'Fantasy fiction', 'nyt:paperback-graphic-books=2014-11-09',
            'New York Times bestseller', 'Brothers and sisters', 'Charms', 'Juvenile Fiction',
            'Cartoons and comics', 'Fantasy', 'Siblings', 'Imaginary places', 'Magic',
            'Single parent families', 'Comics & Graphic Novels', 'Graphic Novels',
            'collectionID:EanesChallenge', 'Kidnapping', 'Porte-bonheur', 'Bandes dessinées',
            'Frères et sœurs', 'Maisons hantées', 'Surnaturel', 'Monstres', 'Amulettes',
            'Bandes dessinées fantastiques', 'Romans graphiques', 'Frères et soeurs',
            'Good and evil', 'Monsters', 'French language materials',
            'Romans, nouvelles, etc. pour la jeunesse', 'Bien', 'Mal', 'Siblings, fiction',
            'Comics', 'Middle Grade', 'Childrens', 'Young Adult', 'Graphic Novels Comics',
            'Graphic novel'
        ];

        assert.deepEqual(normalizeSubjects(amulet, 'es'), [
            'Cómics y novela gráfica',
            'Ficción juvenil',
            'Fantasmas',
            'Fenómenos paranormales',
            'Robots',
            'Aventura'
        ]);

        const bigGame = [
            'Juvenile Fiction', 'Bildungsromans', 'Survival', 'Fiction', 'Hunting stories',
            'Spanish language materials', 'Ritos y ceremonias', 'Novela juvenil', 'Terroristas',
            'Action & Adventure', 'Survival Stories', 'Presidents', 'Survival skills',
            'Spanish language'
        ];

        assert.deepEqual(normalizeSubjects(bigGame, 'es'), [
            'Supervivencia',
            'Ficción juvenil',
            'Novela de aprendizaje',
            'Aventura'
        ]);
    });

    it('rejects catalog artifacts, scores, units, and unmapped foreign noise', () => {
        const adversarial = [
            '5.8',
            '12 cm',
            '250 g',
            '3rd and 4th grades',
            'Children: Grades 2-3',
            'collectionID:EanesChallenge',
            'nyt:paperback-graphic-books=2014-11-09',
            'open_syllabus_project',
            'Ukraïnsʹka pravoslavna hromada Uspinni︠a︡ Presvi︠a︡toĭ Bohorodyt︠s︡i v Valeĭ-Sureĭ, B.K',
            'Chang pian xiao shuo',
            'Dorf',
            'Cliffs Notes',
            'Sprookjesfiguren',
            'Queesten',
            'Armstrong Elementary',
            'Turkish Delight',
            'Boys, fiction',
            'Horses, fiction',
            'Narnia (Lugar imaginario)',
            'Narnia (fictional place)',
            'Fantasy fiction, history and criticism',
            "Children's literature, study and teaching",
            'Spanish language materials',
            'Translations from English',
            'PQ2605.A3734',
            '823.912',
            'FIC009000',
            'Vol. 2'
        ];

        assert.deepEqual(normalizeSubjects(adversarial, 'es'), []);
        assert.deepEqual(normalizeSubjects(adversarial, 'en'), []);
    });

    it('enforces default and custom maxCount limits', () => {
        const many = ['Fantasy', 'Adventure', 'Mystery', 'Horror', 'Science fiction', 'Romance', 'History', 'Poetry'];
        assert.equal(normalizeSubjects(many, 'es').length, MAX_IMPORTED_SUBJECTS);
        assert.equal(normalizeSubjects(many, 'es', 3).length, 3);
    });
});
