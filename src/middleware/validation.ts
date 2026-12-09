import { plainToInstance, ClassConstructor } from "class-transformer";
import { validate, ValidationError } from "class-validator";
import { sanitize } from "class-sanitizer";
import { FastifyRequest, FastifyReply } from "fastify";
import Handler from "../common/handler";
import { RES_STATUS, STATUS_CODE } from "../common/satusMessageCode";

function dtoValidationMiddleware<T extends object>(
  type: ClassConstructor<T>,
  skipMissingProperties = false,
  location: 'body' | 'query' | 'params' = 'body'
) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      // Get data from the specified location
      const data = location === 'body' ? req.body : 
                   location === 'query' ? req.query : 
                   req.params;

      // Transform and validate
      const dtoObj = plainToInstance(type, data);
      const errors = await validate(dtoObj, { 
        skipMissingProperties,
        forbidUnknownValues: true,
        whitelist: true
      });

      if (errors.length > 0) {
        const errorMessages = extractErrorMessages(errors);
        return reply.status(STATUS_CODE.EC400).send(
          Handler.Error(RES_STATUS.E2, STATUS_CODE.EC400, errorMessages.join(", "))
        );
      }

      // Sanitize and attach to request
      sanitize(dtoObj);
      req[location] = dtoObj;

      return; // Continue to next handler
    } catch (error: any) {
      console.error("Validation middleware error:", error);
      return reply.status(STATUS_CODE.EC500).send(
        Handler.Error(RES_STATUS.E2, STATUS_CODE.EC500, "Validation failed")
      );
    }
  };
}

function extractErrorMessages(errors: ValidationError[]): string[] {
  return errors.flatMap(error => {
    const messages = Object.values(error.constraints || {});
    if (error.children?.length) {
      messages.push(...extractErrorMessages(error.children));
    }
    return messages;
  });
}

export default dtoValidationMiddleware;