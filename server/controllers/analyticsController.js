import { analyticsModel } from '../models/analyticsModel.js';
import { successResponse } from '../utils/responseHandler.js';

export const analyticsController = {
  async getDashboard(req, res, next) {
    try {
      const { data, source } = await analyticsModel.getDashboard();
      return successResponse(res, {
        message: 'Nandurbar district composite dashboard retrieved successfully',
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },

  async getDistrictComparison(req, res, next) {
    try {
      const { data, source } = await analyticsModel.getDistrictComparison();
      return successResponse(res, {
        message: 'Nandurbar 6-taluka Relative Education Gap comparison retrieved successfully',
        data,
        source,
        extraMeta: {
          note: 'Relative Gap Index is Min-Max normalized strictly across the 6 Nandurbar talukas using 4 school/village-match indicators.',
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async getSanitation(req, res, next) {
    try {
      const { data, source } = await analyticsModel.getSanitation();
      return successResponse(res, {
        message: 'Nandurbar taluka/block sanitation coverage retrieved successfully',
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },

  async getTransportation(req, res, next) {
    try {
      const { data, source } = await analyticsModel.getTransportation();
      return successResponse(res, {
        message: 'Nandurbar district OSM road network summary retrieved successfully',
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },
};
