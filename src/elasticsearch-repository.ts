import type { Client } from "@elastic/elasticsearch";
import type { IMapper } from "@mosconautas/data";
import type {
    Filter,
    FilterMany,
    FilterPage,
    IReadRepository,
    IWriteRepository,
    Page,
    Where,
} from "@mosconautas/database";

export class ElasticSearchRepository<T extends { id: number | string }, S extends object>
    implements IWriteRepository<T>, IReadRepository<T>
{
    constructor(
        protected readonly _index: string,
        protected readonly _client: Client,
        protected readonly _mapper: IMapper<T, S>
    ) {}

    public async find(filter?: FilterMany<T> | undefined): Promise<T[]> {
        throw new Error("Method not implemented.");
    }

    public async findOne(filter: Filter<T> & { where: Where<keyof T> }): Promise<T | null> {
        throw new Error("Method not implemented.");
    }

    public async findById(id: string | number): Promise<T | null>;
    public async findById(ids: (string | number)[]): Promise<T[]>;
    public async findById(ids: unknown): Promise<T[] | T | null> {
        const _ids = Array.isArray(ids) ? ids : [ids];

        return this._client
            .mget({
                index: this._index,
                body: {
                    docs: _ids.map((id) => ({ _id: id.toString() })),
                },
            })
            .then((response) => {
                console.log(response.body.docs);
                return Promise.all(response.body.docs.map((doc: any) => this._mapper.toEntity(doc._source)));
            })
            .then((entities) => (Array.isArray(ids) ? entities : entities[0] ?? null));
    }

    public async paginate(filter?: FilterPage<T> | undefined): Promise<Page<T>> {
        throw new Error("Method not implemented.");
    }

    public async create(entity: T, context?: object): Promise<{ created: boolean; entity: T }> {
        return this._client
            .index({
                id: entity.id.toString(),
                index: this._index,
                body: this._mapper.toJSON(entity, context),
            })
            .then((response) => ({ created: response.statusCode === 201, entity: entity }));
    }

    public async update(entity: T, context?: object): Promise<{ updated: boolean; entity: T }> {
        return this._client
            .update({
                id: entity.id.toString(),
                index: this._index,
                body: {
                    doc: this._mapper.toJSON(entity, context),
                },
            })
            .then((response) => ({ updated: response.statusCode === 200, entity: entity }));
    }

    public async delete(entity: T): Promise<{ deleted: boolean; entity: T }> {
        return this._client
            .delete({
                id: entity.id.toString(),
                index: this._index,
            })
            .then((response) => ({ deleted: response.statusCode === 200, entity: entity }));
    }

    public async deleteById(id: string | number): Promise<boolean>;
    public async deleteById(ids: Array<string | number>): Promise<boolean[]>;
    public async deleteById(): Promise<boolean | boolean[]> {
        // biome-ignore lint/style/noArguments: <explanation>
        const args = arguments;

        const ids = Array.isArray(args[0]) ? args[0] : [args[0]];
        const isSingle = typeof args[0] === "string" || typeof args[0] === "number";

        const deleteds = await this._client
            .bulk({
                body: ids.flatMap((id) => [{ delete: { _index: this._index, _id: id.toString() } }]),
            })
            .then((response) => response.body.items.map((item: any) => item.delete.result === "deleted"));

        if (isSingle) {
            return deleteds[0];
        }

        return deleteds;
    }
}
