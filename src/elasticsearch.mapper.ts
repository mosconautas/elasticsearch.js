import { MapperBase } from "@mosconautas/data";

export abstract class ElasticSearchMapper<T extends object, S extends object> extends MapperBase<T, S> {}
