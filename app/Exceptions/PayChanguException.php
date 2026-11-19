<?php

namespace App\Exceptions;

use Exception;

class PayChanguException extends Exception
{
    private ?int $httpStatus;
    private ?string $apiMessage;
    private mixed $rawResponse;

    public function __construct(
        string $message,
        int $code = 0,
        ?int $httpStatus = null,
        ?string $apiMessage = null,
        mixed $rawResponse = null,
        ?\Throwable $previous = null
    ) {
        parent::__construct($message, $code, $previous);
        $this->httpStatus = $httpStatus;
        $this->apiMessage = $apiMessage;
        $this->rawResponse = $rawResponse;
    }

    public function getHttpStatus(): ?int
    {
        return $this->httpStatus;
    }

    public function getApiMessage(): ?string
    {
        return $this->apiMessage;
    }

    public function getRawResponse(): mixed
    {
        return $this->rawResponse;
    }
}
