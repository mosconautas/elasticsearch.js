import { Client, type ClientOptions } from "@elastic/elasticsearch";

export class ElasticSearchClient {
    private static _instance: ElasticSearchClient;
    public static get instance() {
        if (!ElasticSearchClient._instance) {
            ElasticSearchClient._instance = new ElasticSearchClient();
        }

        return ElasticSearchClient._instance;
    }

    private _ref: Client | null;
    public get ref() {
        if (!this._ref) {
            throw new Error("ElasticSearch is not initialized or not installed dependencies '@elastic/elasticsearch'");
        }

        return this._ref;
    }

    constructor() {
        this._ref = null;
    }

    public async initialize(settings: ClientOptions) {
        this._ref = new Client(settings);
    }
}
