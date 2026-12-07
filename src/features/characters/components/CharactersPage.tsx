import { useCharacterList } from '../use-character-list';
import type { CharacterListSearch } from '../model';
import { useLocale } from '../../../shared/i18n';

// Placeholder wiring of route state to the API; the full UI (filters, table,
// sorting, pagination) arrives with the list page commit.
export function CharactersPage({ search }: { search: CharacterListSearch }) {
  const { ui } = useLocale();
  const query = useCharacterList(search);

  return (
    <section>
      <h1 className="text-xl font-semibold">{ui.characters.title}</h1>
      {query.isPending ? <p>{ui.common.loading}</p> : null}
      {query.isError ? <p>{String(query.error)}</p> : null}
      {query.data ? (
        <ul className="mt-3 space-y-1">
          {query.data.data.map((card) => (
            <li key={card.id}>
              {card.name} — {card.level} {card.className}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
