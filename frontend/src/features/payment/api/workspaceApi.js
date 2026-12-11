import client from '../../../api/axiosClient'
export const workspaceApi = {
    options: (params, config) => client.get('/payment-workspace/options', { ...config, params }),
    obligations: (params, config) => client.get('/payment-workspace/obligations', { ...config, params }),
    history: (params, config) => client.get('/payment-workspace/history', { ...config, params }),
    statistics: (params, config) => client.get('/payment-workspace/statistics', { ...config, params }),
    historyLines: (params, config) => client.get('/payment-workspace/history-lines', { ...config, params }),
    fundHouseholds: (id, config) => client.get(`/payment-workspace/funds/${id}/households`, config),
    collectFund: payload => client.post('/payment-workspace/funds/collect', payload),
    contribute: payload => client.post('/payment-workspace/contributions', payload),
    reconcile: ids => client.get('/payment-workspace/reconcile', { params: { ids: ids.join(',') } }),
    receipt: (id, config) => client.get(`/payment-workspace/receipts/${id}`, config),
}
