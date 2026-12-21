export class Website {
  constructor(
    public readonly id: string,
    public readonly url: string,
    public readonly name: string | null,
    public readonly workspaceId: string,
    public readonly lastAnalysisAt: Date | null,
    public readonly createdAt: Date,
  ) {}
}
