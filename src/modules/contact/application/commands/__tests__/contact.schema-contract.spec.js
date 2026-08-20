import { describe, expect, it, vi } from 'vitest';
import { AddContactInteractionCommand } from '../add-contact-interaction.command.js';
import { GetContactDetailsQuery } from '../get-contact-details.query.js';

describe('Contact schema contract', () => {
  it('creates contact interactions with Activity.action and occurredAt', async () => {
    const occurredAt = new Date('2026-05-08T12:00:00.000Z');
    const interaction = { id: 5, action: 'call', occurredAt };
    const contactRepo = {
      findActiveContact: vi.fn().mockResolvedValue({ id: 1, organizationId: 10, active: true }),
      createActivity: vi.fn().mockResolvedValue(interaction),
      updateContact: vi.fn().mockResolvedValue({ count: 1 })
    };
    const unitOfWork = { run: vi.fn((work) => work({ ormTransaction: Symbol('tx') })) };
    const eventBus = { publish: vi.fn() };
    const command = new AddContactInteractionCommand({ contactRepo, unitOfWork, eventBus });

    const result = await command.execute({
      contactId: 1,
      organizationId: 10,
      action: 'call',
      description: 'Called the contact',
      occurredAt,
      createdBy: 99,
      metadata: { source: 'dashboard' }
    });

    expect(result).toEqual({ interaction });
    const activityData = contactRepo.createActivity.mock.calls[0][0];
    expect(activityData).toMatchObject({
      organizationId: 10,
      action: 'call',
      description: 'Called the contact',
      entityType: 'contact',
      entityId: 1,
      userId: 99,
      occurredAt,
      metadata: { source: 'dashboard' }
    });
    expect(activityData).not.toHaveProperty('type');
    expect(activityData).not.toHaveProperty('title');
    expect(activityData).not.toHaveProperty('interactionType');
  });

  it('returns contact and Activity rows without invalid Lead/Case associations', async () => {
    const contact = { id: 1, organizationId: 10, type: 'personal', email: 'a@example.com', active: true };
    const interactions = [{ id: 2, action: 'call' }];
    const contactRepo = {
      findActiveContact: vi.fn().mockResolvedValue(contact),
      findInteractions: vi.fn().mockResolvedValue(interactions)
    };
    const query = new GetContactDetailsQuery({ contactRepo });

    await expect(query.execute({ contactId: 1, organizationId: 10 })).resolves.toEqual({ contact, interactions });
    expect(contactRepo).not.toHaveProperty('findAssociatedLeads');
    expect(contactRepo).not.toHaveProperty('findAssociatedCases');
  });
});
