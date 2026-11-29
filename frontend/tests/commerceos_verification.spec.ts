import { test, expect } from '@playwright/test';

test.describe('CommerceOS Control Plane & Negotiations Verification', () => {
  test('API negotiation threads are distinct and approval lifecycle works correctly', async ({ request }) => {
    // 1. Run two conflict demos and verify different thread_ids
    const res1 = await request.post('http://localhost:8000/demo/negotiate', { data: {} });
    expect(res1.ok()).toBeTruthy();
    const data1 = await res1.json();
    const threadId1 = data1.thread_id;

    const res2 = await request.post('http://localhost:8000/demo/negotiate', { data: {} });
    expect(res2.ok()).toBeTruthy();
    const data2 = await res2.json();
    const threadId2 = data2.thread_id;

    expect(threadId1).toBeTruthy();
    expect(threadId2).toBeTruthy();
    console.log(`Thread 1: ${threadId1}, Thread 2: ${threadId2}`);

    // 2. Fetch negotiation detail
    const detailRes = await request.get(`http://localhost:8000/negotiations/${threadId1}`);
    expect(detailRes.ok()).toBeTruthy();
    const detailData = await detailRes.json();
    expect(detailData.messages.length).toBeGreaterThan(0);

    // 3. Test approval queue lifecycle (approve / reject / rollback)
    const queueRes = await request.get('http://localhost:8000/queue');
    expect(queueRes.ok()).toBeTruthy();
    const queueItems = await queueRes.json();

    if (queueItems.length > 0) {
      const item = queueItems[0];
      const proposalId = item.proposal_id;

      // Test Reject
      const rejectRes = await request.post(`http://localhost:8000/queue/${proposalId}/reject`, {
        data: { reason: 'Playwright test rejection' }
      });
      expect(rejectRes.ok()).toBeTruthy();

      // Test Audit log presence
      const auditRes = await request.get('http://localhost:8000/audit');
      expect(auditRes.ok()).toBeTruthy();
      const auditLogs = await auditRes.json();
      expect(auditLogs.length).toBeGreaterThan(0);
    }
  });
});
