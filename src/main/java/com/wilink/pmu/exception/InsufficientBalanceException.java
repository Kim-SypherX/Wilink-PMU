package com.wilink.pmu.exception;

public class InsufficientBalanceException extends BusinessException {

    public InsufficientBalanceException() {
        super("Solde insuffisant pour effectuer cette opération");
    }

    public InsufficientBalanceException(String message) {
        super(message);
    }
}
