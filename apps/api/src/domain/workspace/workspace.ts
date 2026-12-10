export type WorkspacePlan = 'free' | 'pro' | 'enterprise';

export class Workspace {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly plan: WorkspacePlan,
    public readonly userId: string,
    public readonly createdAt: Date,
  ) {}
}
