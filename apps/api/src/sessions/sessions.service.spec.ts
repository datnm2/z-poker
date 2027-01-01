import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { SessionsService } from "./sessions.service";

const DEALER = { userId: "dealer", domain: "acme.com" } as never;
const PLAYER = { userId: "p1", domain: "acme.com" } as never;

function setup(opts: { target: string; others: number; isLocked?: boolean }) {
  const session = { id: "s1", domain: "acme.com", createdBy: "dealer", isLocked: !!opts.isLocked };
  const count = { where: () => count, andWhere: () => count, getCount: async () => opts.others };
  const sessionPlayers = {
    findOne: async () => ({ id: "sp1", sessionId: "s1", playerId: opts.target }),
    createQueryBuilder: () => count,
    delete: jest.fn(),
  };
  const events = { publish: jest.fn() };
  const service = new SessionsService(
    { findOne: async () => session } as never,
    sessionPlayers as never,
    {} as never,
    {} as never,
    events as never,
    {} as never,
    {} as never,
    { invalidateForEvent: jest.fn() } as never,
    {} as never,
  );
  return { service, session, sessionPlayers, events };
}

describe("SessionsService.removePlayer", () => {
  it("lets the dealer leave the table, even alone, and stay the dealer", async () => {
    const { service, session, sessionPlayers, events } = setup({ target: "dealer", others: 0 });
    await service.removePlayer("s1", "sp1", DEALER);
    expect(sessionPlayers.delete).toHaveBeenCalledWith({ id: "sp1", sessionId: "s1" });
    expect(events.publish).toHaveBeenCalledWith(
      expect.objectContaining({ type: "session.player_removed", playerId: "dealer" }),
    );
    expect(session.createdBy).toBe("dealer");
  });

  it("lets the dealer remove others once three have joined", async () => {
    const { service, sessionPlayers } = setup({ target: "p1", others: 3 });
    await service.removePlayer("s1", "sp1", DEALER);
    expect(sessionPlayers.delete).toHaveBeenCalled();
  });

  it.each([
    ["the dealer removes someone with too few others", DEALER, { target: "p1", others: 2 }, ForbiddenException],
    ["a player removes someone", PLAYER, { target: "p2", others: 5 }, ForbiddenException],
    ["the dealer leaves a locked session", DEALER, { target: "dealer", others: 5, isLocked: true }, BadRequestException],
  ])("refuses when %s", async (_name, user, opts, error) => {
    const { service, sessionPlayers } = setup(opts);
    await expect(service.removePlayer("s1", "sp1", user)).rejects.toThrow(error);
    expect(sessionPlayers.delete).not.toHaveBeenCalled();
  });
});
