import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFetch = vi.fn();
const mockCreate = vi.fn();
const mockVerify = vi.fn();
const mockSessionCreate = vi.fn();
const mockPatchCommit = vi.fn();

vi.mock('stripe', () => ({
  default: vi.fn().mockImplementation(() => ({
    checkout: { sessions: { create: mockSessionCreate } },
  })),
}));

vi.mock('@/lib/sanity/client/client', () => ({
  client: {
    withConfig: () => ({
      fetch: mockFetch,
      create: mockCreate,
      patch: () => ({ set: () => ({ commit: mockPatchCommit }) }),
    }),
  },
}));

vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: mockVerify }));

vi.mock('@/env/serverEnv', () => ({
  serverEnv: {
    STRIPE_SECRET_KEY: 'sk_test',
    SANITY_API_READ_TOKEN: 'r',
    SANITY_API_WRITE_TOKEN: 'w',
  },
}));

vi.mock('@/env/clientEnv', () => ({
  clientEnv: { NEXT_PUBLIC_SITE_URL: 'https://example.test' },
}));

const { POST } = await import('../route');

const validBody = {
  productId: 'prod_1',
  turnstileToken: 'tok',
  student: {
    firstName: 'Sam',
    lastName: 'Student',
    email: 'sam@example.com',
    phone: '555-1234',
    age: 12,
  },
  parent: {
    firstName: 'Pat',
    lastName: 'Parent',
    email: 'pat@example.com',
    phone: '555-5678',
  },
};

function postRequest(body: unknown) {
  return new Request('http://localhost/api/register', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/register', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockCreate.mockReset();
    mockVerify.mockReset();
    mockSessionCreate.mockReset();
    mockPatchCommit.mockReset();
  });

  it('rejects a failed bot check before touching Sanity', async () => {
    mockVerify.mockResolvedValue(false);

    const res = await POST(postRequest(validBody));

    expect(res.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON', async () => {
    const res = await POST(postRequest('not json'));
    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('rejects an invalid payload even with a valid token', async () => {
    mockVerify.mockResolvedValue(true);

    const res = await POST(
      postRequest({
        ...validBody,
        parent: { ...validBody.parent, email: 'not-an-email' },
      })
    );

    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('passes the token and action to verification', async () => {
    mockVerify.mockResolvedValue(true);
    mockFetch.mockResolvedValue(null); // product not found -> 404

    const res = await POST(postRequest(validBody));

    expect(mockVerify).toHaveBeenCalledWith(
      expect.objectContaining({ token: 'tok', action: 'registration' })
    );
    expect(res.status).toBe(404);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('shows the term on checkout and stores it with the registration', async () => {
    mockVerify.mockResolvedValue(true);
    mockFetch.mockResolvedValue({
      _id: 'prod_1',
      name: 'Acting II (Ages 11-14)',
      stripePriceId: 'price_123',
      stripeMode: 'subscription',
      maxSpots: null,
      termLabel: 'Spring 2027',
      termStartDate: '2027-01-12',
      termEndDate: '2999-05-15',
      registrationCount: 0,
    });
    mockCreate.mockResolvedValue({ _id: 'reg_1' });
    mockSessionCreate.mockResolvedValue({
      id: 'cs_1',
      url: 'https://checkout.test',
    });

    const res = await POST(postRequest(validBody));

    expect(res.status).toBe(200);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ term: 'Spring 2027' })
    );
    const params = mockSessionCreate.mock.calls[0][0];
    expect(params.custom_text.submit.message).toBe(
      'Spring 2027 · Jan 12, 2027 – May 15, 2999'
    );
    expect(params.metadata.term).toBe('Spring 2027');
    expect(params.subscription_data).toEqual({
      metadata: { registrationId: 'reg_1', term: 'Spring 2027' },
      description: 'Acting II (Ages 11-14) — Spring 2027',
    });
  });

  it('leaves checkout unchanged when the product has no term', async () => {
    mockVerify.mockResolvedValue(true);
    mockFetch.mockResolvedValue({
      _id: 'prod_1',
      name: 'Summer Camp',
      stripePriceId: 'price_456',
      stripeMode: 'payment',
      maxSpots: null,
      termLabel: null,
      termStartDate: null,
      termEndDate: null,
      registrationCount: 0,
    });
    mockCreate.mockResolvedValue({ _id: 'reg_2' });
    mockSessionCreate.mockResolvedValue({
      id: 'cs_2',
      url: 'https://checkout.test',
    });

    const res = await POST(postRequest(validBody));

    expect(res.status).toBe(200);
    const params = mockSessionCreate.mock.calls[0][0];
    expect(params.custom_text).toBeUndefined();
    expect(params.metadata).toEqual({ registrationId: 'reg_2' });
    expect(mockCreate.mock.calls[0][0]).not.toHaveProperty('term');
  });

  it('accepts a blank student email and phone and leaves them off', async () => {
    mockVerify.mockResolvedValue(true);
    mockFetch.mockResolvedValue({
      _id: 'prod_1',
      name: 'Acting II (Ages 11-14)',
      stripePriceId: 'price_123',
      stripeMode: 'payment',
      maxSpots: null,
      termLabel: null,
      termStartDate: null,
      termEndDate: null,
      registrationCount: 0,
    });
    mockCreate.mockResolvedValue({ _id: 'reg_3' });
    mockSessionCreate.mockResolvedValue({
      id: 'cs_3',
      url: 'https://checkout.test',
    });

    const res = await POST(
      postRequest({
        ...validBody,
        student: { ...validBody.student, email: '  ', phone: '' },
      })
    );

    expect(res.status).toBe(200);
    const doc = mockCreate.mock.calls[0][0];
    expect(doc).not.toHaveProperty('studentEmail');
    expect(doc).not.toHaveProperty('studentPhone');
  });

  it('still rejects a student email that is filled in but invalid', async () => {
    mockVerify.mockResolvedValue(true);

    const res = await POST(
      postRequest({
        ...validBody,
        student: { ...validBody.student, email: 'not-an-email' },
      })
    );

    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
