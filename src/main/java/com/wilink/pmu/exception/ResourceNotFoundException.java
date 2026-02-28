package com.wilink.pmu.exception;

public class ResourceNotFoundException extends BusinessException {

    public ResourceNotFoundException(String resourceName, Object id) {
        super(resourceName + " introuvable avec l'identifiant : " + id);
    }
}
