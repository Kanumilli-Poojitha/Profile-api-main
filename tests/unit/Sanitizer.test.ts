import { sanitizer } from '../../src/middleware/sanitizer';
import { Request, Response } from 'express';

describe('Sanitizer Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: jest.Mock;

  beforeEach(() => {
    mockResponse = {};
    nextFunction = jest.fn();
  });

  it('should sanitize string elements in body and query', () => {
    mockRequest = {
      body: {
        name: '  John Doe <script>alert("xss")</script>  ',
        nested: {
          tag: '<b>bold</b>',
          array: ['<i>italic</i>', 123, null],
        },
      },
      query: {
        search: '<img src=x onerror=alert(1)>',
      },
    };

    sanitizer(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockRequest.body.name).toBe('John Doe &lt;script&gt;alert("xss")&lt;/script&gt;');
    expect(mockRequest.body.nested.tag).toBe('<b>bold</b>');
    expect(mockRequest.body.nested.array[0]).toBe('<i>italic</i>');
    expect(mockRequest.body.nested.array[1]).toBe(123);
    expect(mockRequest.body.nested.array[2]).toBeNull();
    expect(mockRequest.query.search).toContain('<img');
    expect(mockRequest.query.search).not.toContain('onerror');
    expect(nextFunction).toHaveBeenCalledTimes(1);
  });

  it('should handle missing body and query safely', () => {
    mockRequest = {};

    sanitizer(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(nextFunction).toHaveBeenCalledTimes(1);
  });
});
