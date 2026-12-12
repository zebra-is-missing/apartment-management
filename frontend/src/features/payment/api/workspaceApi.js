import client from '../../../api/axiosClient'
export const workspaceApi = {
    options: (_params, config) => client.get('/payment-workspace/options', config),
    obligations: (params, config) => client.get('/payment-workspace/obligations', { ...config, params }),
    history: (params, config) => client.get('/payment-workspace/history', { ...config, params }),
    statistics: (params, config) => client.get('/payment-workspace/statistics', { ...config, params }),
    historyLines: (params, config) => client.get('/payment-workspace/history-lines', { ...config, params }),
    fundHouseholds: (id, config) => client.get(`/payment-workspace/funds/${id}/households`, config),
    collectFund: payload => client.post('/payment-workspace/funds/collect', payload),
    contribute: payload => client.post('/payment-workspace/contributions', payload),
    reconcile: ids => client.get('/payment-workspace/reconcile', { params: { ids: ids.join(',') } }),
    cancelPayment: (id, body) => client.post(`/payments/${id}/cancel`, body),
    deleteCharge: (id, body) => client.post(`/apartment-fees/${id}/delete`, body),
    corrections: (params, config) => client.get(`/payment-workspace/corrections`, { ...config, params }),
    receipt: (id, config) => client.get(`/payment-workspace/receipts/${id}`, config),
}
