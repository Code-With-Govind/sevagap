import { districtModel } from '../models/districtModel.js';
import { successResponse, errorResponse } from '../utils/responseHandler.js';

export const districtController = {
  async getDistricts(req, res, next) {
    try {
      const { data, source } = await districtModel.getAll();
      return successResponse(res, {
        message: 'Nandurbar district baseline retrieved successfully',
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },

  async getDistrictById(req, res, next) {
    try {
      const { districtId } = req.params;
      const { data, source } = await districtModel.getById(districtId);

      if (!data) {
        return errorResponse(res, {
          message: `District '${districtId}' is outside the Nandurbar-only project scope.`,
          statusCode: 404,
          errorCode: 'DISTRICT_NOT_FOUND',
        });
      }

      return successResponse(res, {
        message: `District details for '${data.district_name}' retrieved successfully`,
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },

  async getTalukas(req, res, next) {
    try {
      const { data, source } = await districtModel.getTalukas();
      return successResponse(res, {
        message: 'Nandurbar 6-taluka master features retrieved successfully',
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },

  async getTalukaById(req, res, next) {
    try {
      const { talukaId } = req.params;
      const { data, source } = await districtModel.getTalukaById(talukaId);

      if (!data) {
        return errorResponse(res, {
          message: `Taluka '${talukaId}' was not found in Nandurbar district.`,
          statusCode: 404,
          errorCode: 'TALUKA_NOT_FOUND',
        });
      }

      return successResponse(res, {
        message: `Taluka profile for '${data.taluka_name}' retrieved successfully`,
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },

  async getVillages(req, res, next) {
    try {
      const { taluka = '', search = '', matched = '' } = req.query;
      const { data, source } = await districtModel.getVillages({ taluka, search, matched });
      return successResponse(res, {
        message: `Retrieved ${data.totalCount} of ${data.masterVillageTotal} Nandurbar village records`,
        data,
        source,
      });
    } catch (err) {
      next(err);
    }
  },
};
