import mongoose, { type Model, Schema } from 'mongoose';
import type { DatabaseSchema } from './store.ts';

export interface StoredDocument {
  id: string;
  userId?: string;
  email?: string;
  _id?: string;
  [key: string]: unknown;
}

type CollectionName = keyof DatabaseSchema;

const collectionDefinitions: Array<[CollectionName, string, string]> = [
  ['users', 'User', 'users'],
  ['businesses', 'Business', 'businesses'],
  ['products', 'Product', 'products'],
  ['content', 'GeneratedContent', 'generated_content'],
  ['campaigns', 'Campaign', 'campaigns'],
  ['campaignMetrics', 'CampaignMetric', 'campaign_metrics'],
  ['customers', 'Customer', 'customers'],
  ['segments', 'CustomerSegment', 'customer_segments'],
  ['offers', 'Offer', 'offers'],
  ['insights', 'AIRecommendation', 'ai_recommendations'],
  ['leads', 'WaitlistLead', 'waitlist_leads'],
];

function createCollectionModel(name: string, collection: string): Model<StoredDocument> {
  const schema = new Schema<StoredDocument>(
    {
      _id: { type: String },
      id: { type: String, required: true },
      userId: { type: String, index: true },
      email: { type: String, lowercase: true, trim: true },
    },
    { collection, strict: false, versionKey: false },
  );
  schema.index({ id: 1 }, { unique: true });
  if (name === 'User') {
    schema.index({ email: 1 }, { unique: true });
  }

  return (mongoose.models[name] as Model<StoredDocument> | undefined)
    ?? mongoose.model<StoredDocument>(name, schema);
}

export const mongoModels = Object.fromEntries(
  collectionDefinitions.map(([key, name, collection]) => [
    key,
    createCollectionModel(name, collection),
  ]),
) as Record<CollectionName, Model<StoredDocument>>;

export const collectionNames = collectionDefinitions.map(([key]) => key) as CollectionName[];
